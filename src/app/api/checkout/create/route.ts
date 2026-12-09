import { getPublicOrigin } from "@/lib/http/publicOrigin";
import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { createPaymentGatewayInvoice } from "@/lib/payments/gateway";
import {
  computeCheckoutQuote,
  detectTierViolations,
  validateInvitationPublishReadiness,
} from "@/lib/payments/pricing";
import { higherTier, parseTier } from "@/lib/tiers";
import { formatIntlAmount, intlPriceFor, isIntlCountry } from "@/lib/payments/intlPrices";
import { createDodoCheckoutSession, dodoProductId, intlGateway, isDodoConfigured } from "@/lib/payments/dodo";
import { createStripeCheckoutSession, isStripeConfigured } from "@/lib/payments/stripe";
import type { InvitationTier } from "@/types/invitation";
import { getPricingSettings } from "@/lib/payments/pricingSettings";
import { guardVoucherAttempt } from "@/lib/payments/voucherGuard";
import {
  isManualPaymentMode,
  MANUAL_INVOICE_TTL_HOURS,
  MANUAL_UNIQUE_CODE_MAX,
  pickManualUniqueCode,
} from "@/lib/payments/mode";
import { generateGatewayReference } from "@/lib/payments/signature";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { checkoutQuoteRequestSchema, parseInvitationContent } from "@/lib/validators";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "SUPABASE_NOT_CONFIGURED",
          message: "Database pembayaran belum dikonfigurasi pada server.",
        },
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = checkoutQuoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? "Permintaan checkout tidak valid.";
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: firstMsg } },
      { status: 400 },
    );
  }

  const manualMode = isManualPaymentMode();
  // Mode manual hanya menerima QRIS (tanpa biaya admin VA).
  const req = manualMode ? { ...parsed.data, payment_method: "qris" as const } : parsed.data;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }

  const admin = createSupabaseAdminClient();

  // Rate limit 10 pembuatan invoice per menit per pengguna
  const { data: withinLimit } = await admin.rpc("hit_rate_limit", {
    p_bucket_key: `checkout:${user.id}`,
    p_max_hits: 10,
    p_window_seconds: 60,
  });

  if (withinLimit === false) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak permintaan checkout. Silakan tunggu sebentar.",
        },
      },
      { status: 429 },
    );
  }

  const needsInvitation =
    req.item_type === "lite" ||
    req.item_type === "pro" ||
    req.item_type === "gold" ||
    req.item_type === "renew_1y";

  if (needsInvitation && !req.invitation_id) {
    return NextResponse.json(
      {
        error: {
          code: "INVITATION_REQUIRED",
          message: "ID undangan wajib disertakan untuk paket ini.",
        },
      },
      { status: 400 },
    );
  }

  let existingTier: InvitationTier | undefined;
  let alreadyHasQrCheckin = false;
  let isWhitelabelInvitation = false;
  let invCountry: "id" | "my" | "uk" | "us" | "ae" | "sg" | undefined;
  let invActiveTier: InvitationTier | null = null;

  if (req.invitation_id) {
    const { data: inv } = await supabase
      .from("invitations")
      .select(
        "id, owner_id, tier, status, published_at, has_qr_checkin, is_whitelabel, content_json",
      )
      .eq("id", req.invitation_id)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!inv) {
      return NextResponse.json(
        { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
        { status: 404 },
      );
    }

    if (req.item_type === "renew_1y" && !inv.published_at) {
      return NextResponse.json(
        {
          error: {
            code: "RENEW_REQUIRES_PUBLISHED_INVITATION",
            message: "Undangan draf belum pernah aktif. Pilih paket Lite, Pro, atau Gold.",
          },
        },
        { status: 422 },
      );
    }

    const content = parseInvitationContent(inv.content_json);

    if (req.item_type === "lite" || req.item_type === "pro" || req.item_type === "gold") {
      // Fitur dicek terhadap paket tertinggi antara paket yang dibeli dan paket undangan saat ini.
      const effectiveTier = higherTier(req.item_type, parseTier(inv.tier));
      const liteViolations = detectTierViolations(content, effectiveTier);
      if (liteViolations.length > 0) {
        return NextResponse.json(
          {
            error: {
              code: "CHECKOUT_BLOCKED",
              message: liteViolations[0]!,
              details: liteViolations,
            },
          },
          { status: 422 },
        );
      }
    }

    if (req.item_type === "lite" || req.item_type === "pro" || req.item_type === "gold") {
      const readinessIssues = validateInvitationPublishReadiness(content);
      if (readinessIssues.length > 0) {
        return NextResponse.json(
          {
            error: {
              code: "CHECKLIST_INCOMPLETE",
              message: readinessIssues[0]!,
              details: readinessIssues,
            },
          },
          { status: 422 },
        );
      }
    }

    invCountry = content.meta.country;
    invActiveTier = inv.status === "active" ? parseTier(inv.tier) : null;
    existingTier = inv.tier;
    alreadyHasQrCheckin = inv.has_qr_checkin;
    isWhitelabelInvitation = inv.is_whitelabel;
  }

  // Pelanggan luar negeri (Malaysia, UK, Amerika, UEA): bayar kartu lewat Stripe dalam mata uang setempat.
  if (isIntlCountry(invCountry)) {
    const price = intlPriceFor(invCountry, req.item_type, { activeTier: invActiveTier });
    if (!price || !req.invitation_id) {
      return NextResponse.json(
        {
          error: {
            code: "INTL_ITEM_UNSUPPORTED",
            message: "Paket ini belum tersedia untuk pembayaran luar negeri. Hubungi kami lewat WhatsApp.",
          },
        },
        { status: 422 },
      );
    }
    const useDodo = intlGateway() === "dodo";
    if (useDodo ? !isDodoConfigured() : !isStripeConfigured()) {
      return NextResponse.json(
        {
          error: {
            code: "STRIPE_NOT_CONFIGURED",
            message: "Pembayaran kartu belum aktif di server. Hubungi admin lewat WhatsApp.",
          },
        },
        { status: 503 },
      );
    }

    const stripeRef = generateGatewayReference();
    const stripeBase = process.env.NEXT_PUBLIC_APP_URL || getPublicOrigin(request);
    const tierName = req.item_type === "pro" ? "Pro" : "Lite";
    let session;
    try {
      if (useDodo) {
        const productId = dodoProductId(invCountry, req.item_type === "pro" ? "pro" : "lite", req.item_type === "pro" && invActiveTier === "lite");
        if (!productId) throw new Error("DODO_API_ERROR:ID produk Dodo untuk paket/negara ini belum diisi di env");
        session = await createDodoCheckoutSession({
          gatewayRef: stripeRef,
          productId,
          customerEmail: user.email || "",
          returnUrl: `${stripeBase}/checkout/finish?ref=${encodeURIComponent(stripeRef)}&c=${invCountry ?? ""}`,
        });
      } else
      session = await createStripeCheckoutSession({
        gatewayRef: stripeRef,
        currency: price.currency,
        amountMinor: price.minor,
        productName: `Vowli ${tierName} - digital wedding invitation (1 year)`,
        customerEmail: user.email || "",
        successUrl: `${stripeBase}/checkout/finish?ref=${encodeURIComponent(stripeRef)}&c=${invCountry ?? ""}`,
        cancelUrl: `${stripeBase}/builder/${encodeURIComponent(req.invitation_id)}?tab=8`,
        locale: invCountry === "my" ? "ms" : invCountry === "ae" ? "ar" : "en",
      });
    } catch (e) {
      // Pesan Stripe (mis. "Invalid API Key provided") aman ditampilkan: tidak memuat kunci lengkap.
      const detail = e instanceof Error ? e.message.replace(/^(STRIPE|DODO)_(API|NETWORK)_ERROR:/, "").replace(/(sk|rk|pk)_(test|live)_[A-Za-z0-9]+/g, "$1_$2_***") : "";
      return NextResponse.json(
        {
          error: {
            code: "GATEWAY_ERROR",
            message: `Gagal menghubungi ${useDodo ? "Dodo Payments" : "Stripe"}${detail ? `: ${detail}` : ""}`.slice(0, 220),
          },
        },
        { status: 502 },
      );
    }

    const { data: stripeRow, error: stripeInsertError } = await admin
      .from("transactions")
      .insert({
        user_id: user.id,
        invitation_id: req.invitation_id,
        item_type: req.item_type,
        payment_method: "qris",
        voucher_code: null,
        addons_json: { currency: price.currency, [useDodo ? "dodo_session" : "stripe_session"]: session.id, display: formatIntlAmount(price.minor, price.currency) },
        base_amount: price.minor,
        discount_amount: 0,
        admin_fee: 0,
        gross_amount: price.minor,
        gateway_provider: useDodo ? "dodo" : "stripe",
        gateway_ref: stripeRef,
        snap_token: null,
        payment_url: session.url,
        status: "pending",
        expires_at: new Date(Date.now() + 23 * 3_600_000).toISOString(),
      })
      .select("id, gateway_ref, gross_amount")
      .single();
    if (stripeInsertError || !stripeRow) {
      return NextResponse.json(
        { error: { code: "DB_INSERT_FAILED", message: "Gagal mencatat invoice transaksi." } },
        { status: 500 },
      );
    }
    return NextResponse.json(
      {
        transactionId: stripeRow.id,
        gatewayRef: stripeRow.gateway_ref,
        grossAmount: stripeRow.gross_amount,
        currency: price.currency,
        paymentMethod: "card",
        snapToken: null,
        paymentUrl: session.url,
        reused: false,
      },
      { status: 201 },
    );
  }

  let voucherRow = null;
  if (req.voucher_code) {
    const limited = await guardVoucherAttempt(request, user.id);
    if (limited) return limited;

    const { data: vData } = await admin
      .from("vouchers")
      .select(
        "code, discount_type, discount_value, applicable_items, max_uses, used_count, is_active, expires_at",
      )
      .eq("code", req.voucher_code)
      .maybeSingle();
    voucherRow = vData ?? null;
  }

  const quote = computeCheckoutQuote({
    itemType: req.item_type,
    paymentMethod: req.payment_method,
    addQrCheckin: req.add_qr_checkin,
    alreadyHasQrCheckin,
    existingInvitationTier: existingTier,
    isWhitelabelInvitation,
    voucher: voucherRow,
    prices: (await getPricingSettings()).prices,
  });

  if (req.voucher_code && !quote.appliedVoucherCode) {
    return NextResponse.json(
      {
        error: {
          code: "VOUCHER_REJECTED",
          message:
            quote.voucherRejectionReason ?? "Kode promo tidak ditemukan atau sudah tidak aktif.",
        },
      },
      { status: 422 },
    );
  }

  // Reuse invoice pending identik yang masih berlaku > 10 menit (mencegah klik ganda)
  const reuseCutoffIso = new Date(Date.now() + 10 * 60_000).toISOString();
  let pendingQuery = admin
    .from("transactions")
    .select("id, gateway_ref, gross_amount, payment_method, snap_token, payment_url")
    .eq("user_id", user.id)
    .eq("item_type", req.item_type)
    .eq("payment_method", req.payment_method)
    .eq("status", "pending")
    .gte("gross_amount", quote.grossAmount)
    .lte("gross_amount", quote.grossAmount + (manualMode ? MANUAL_UNIQUE_CODE_MAX : 0))
    .gt("expires_at", reuseCutoffIso)
    .order("created_at", { ascending: false })
    .limit(1);

  if (req.invitation_id) {
    pendingQuery = pendingQuery.eq("invitation_id", req.invitation_id);
  } else {
    pendingQuery = pendingQuery.is("invitation_id", null);
  }

  const { data: existingPending } = await pendingQuery;
  const reusable = existingPending?.[0];
  if (reusable?.payment_url) {
    return NextResponse.json(
      {
        transactionId: reusable.id,
        gatewayRef: reusable.gateway_ref,
        grossAmount: reusable.gross_amount,
        paymentMethod: reusable.payment_method,
        snapToken: reusable.snap_token,
        paymentUrl: reusable.payment_url,
        reused: true,
      },
      { status: 200 },
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", user.id)
    .maybeSingle();

  // Mode manual: tambahkan kode unik 1–999 ke nominal agar setiap pesanan pending
  // punya angka berbeda dan mudah dicocokkan dengan mutasi QRIS.
  let uniqueCode = 0;
  if (manualMode) {
    const { data: clashRows } = await admin
      .from("transactions")
      .select("gross_amount")
      .eq("status", "pending")
      .gte("gross_amount", quote.grossAmount + 1)
      .lte("gross_amount", quote.grossAmount + MANUAL_UNIQUE_CODE_MAX);
    const used = new Set((clashRows ?? []).map((r) => r.gross_amount - quote.grossAmount));
    uniqueCode = pickManualUniqueCode(used);
  }
  const payableAmount = quote.grossAmount + uniqueCode;

  const gatewayRef = generateGatewayReference();
  const origin = getPublicOrigin(request);
  const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || origin;

  let gatewayInvoice;
  try {
    gatewayInvoice = await createPaymentGatewayInvoice({
      gatewayRef,
      grossAmount: payableAmount,
      paymentMethod: req.payment_method,
      customerName: profile?.name || "Pengguna Vowli",
      customerEmail: user.email || "user@vowli.art",
      itemDetails: quote.itemDetails,
      appBaseUrl,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "GATEWAY_ERROR",
          message:
            err instanceof Error && err.message.includes("NOT_CONFIGURED")
              ? "Kunci server Payment Gateway belum dikonfigurasi."
              : "Gagal menghubungi penyedia pembayaran QRIS/VA.",
        },
      },
      { status: 502 },
    );
  }

  const invoiceTtlMs = manualMode ? MANUAL_INVOICE_TTL_HOURS * 3_600_000 : 60 * 60_000;
  const expiresAtIso = new Date(Date.now() + invoiceTtlMs).toISOString();

  const { data: inserted, error: insertError } = await admin
    .from("transactions")
    .insert({
      user_id: user.id,
      invitation_id: req.invitation_id ?? null,
      item_type: req.item_type,
      payment_method: req.payment_method,
      voucher_code: quote.appliedVoucherCode,
      addons_json: manualMode
        ? { qr_checkin: quote.addonQrAmount > 0, unique_code: uniqueCode }
        : { qr_checkin: quote.addonQrAmount > 0 },
      base_amount: quote.baseAmount + quote.addonQrAmount,
      discount_amount: quote.discountAmount,
      admin_fee: quote.adminFee,
      gross_amount: payableAmount,
      gateway_provider: gatewayInvoice.provider,
      gateway_ref: gatewayRef,
      snap_token: gatewayInvoice.snapToken,
      payment_url: gatewayInvoice.paymentUrl,
      status: "pending",
      expires_at: expiresAtIso,
    })
    .select("id, gateway_ref, gross_amount, payment_method, snap_token, payment_url")
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: { code: "DB_INSERT_FAILED", message: "Gagal mencatat invoice transaksi." } },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      transactionId: inserted.id,
      gatewayRef: inserted.gateway_ref,
      grossAmount: inserted.gross_amount,
      paymentMethod: inserted.payment_method,
      snapToken: inserted.snap_token,
      paymentUrl: inserted.payment_url,
      reused: false,
    },
    { status: 201 },
  );
}
