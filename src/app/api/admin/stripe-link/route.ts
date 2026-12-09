import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { getPublicOrigin } from "@/lib/http/publicOrigin";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { formatIntlAmount, intlPriceFor, isIntlCountry } from "@/lib/payments/intlPrices";
import { generateGatewayReference } from "@/lib/payments/signature";
import { createDodoCheckoutSession, dodoProductId, intlGateway, isDodoConfigured } from "@/lib/payments/dodo";
import { createStripeCheckoutSession, isStripeConfigured } from "@/lib/payments/stripe";
import { parseTier } from "@/lib/tiers";
import { parseInvitationContent } from "@/lib/validators";

const schema = z.object({
  invitation_id: z.string().uuid(),
  item_type: z.enum(["lite", "pro"]),
  country: z.enum(["my", "uk", "us", "ae", "sg"]).optional(),
});

/**
 * Admin membuat tautan bayar kartu (Stripe) untuk pesanan luar negeri yang masuk lewat WhatsApp.
 * Tautan dikirim ke pelanggan; setelah dibayar, webhook mengaktifkan undangan otomatis.
 * Tautan berlaku 23 jam; buat ulang bila kedaluwarsa.
 */
export async function POST(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
      { status: admin.reason === "unauthenticated" ? 401 : 403 },
    );
  }
  const useDodo = intlGateway() === "dodo";
  if (useDodo ? !isDodoConfigured() : !isStripeConfigured()) {
    return NextResponse.json(
      { error: { code: "STRIPE_NOT_CONFIGURED", message: useDodo ? "DODO_PAYMENTS_API_KEY belum diisi di server." : "STRIPE_SECRET_KEY belum diisi di server." } },
      { status: 503 },
    );
  }

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Data tidak valid." } },
      { status: 400 },
    );
  }
  const req = parsed.data;
  const db = admin.adminClient;

  const { data: inv } = await db
    .from("invitations")
    .select("id, owner_id, tier, status, content_json, customer_email")
    .eq("id", req.invitation_id)
    .maybeSingle();
  if (!inv) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Undangan tidak ditemukan." } }, { status: 404 });
  }

  const content = parseInvitationContent(inv.content_json);
  const country = isIntlCountry(content.meta.country) ? content.meta.country : req.country;
  if (!country) {
    return NextResponse.json(
      { error: { code: "COUNTRY_REQUIRED", message: "Pilih negara pembeli (Malaysia, UK, Amerika, atau UEA)." } },
      { status: 400 },
    );
  }

  const activeTier = inv.status === "active" ? parseTier(inv.tier) : null;
  const price = intlPriceFor(country, req.item_type, { activeTier });
  if (!price) {
    return NextResponse.json({ error: { code: "UNSUPPORTED", message: "Paket tidak tersedia." } }, { status: 422 });
  }

  let email = inv.customer_email ?? "";
  if (!email) {
    const { data: u } = await db.auth.admin.getUserById(inv.owner_id);
    email = u?.user?.email ?? "";
  }

  const ref = generateGatewayReference();
  const base = process.env.NEXT_PUBLIC_APP_URL || getPublicOrigin(request);
  let session;
  try {
    if (useDodo) {
      const productId = dodoProductId(country, req.item_type === "pro" ? "pro" : "lite", req.item_type === "pro" && activeTier === "lite");
      if (!productId) throw new Error("DODO_API_ERROR:ID produk Dodo untuk paket/negara ini belum diisi di env");
      session = await createDodoCheckoutSession({
        gatewayRef: ref,
        productId,
        customerEmail: email,
        returnUrl: `${base}/checkout/finish?ref=${encodeURIComponent(ref)}&c=${country}`,
      });
    } else
    session = await createStripeCheckoutSession({
      gatewayRef: ref,
      currency: price.currency,
      amountMinor: price.minor,
      productName: `Vowli ${req.item_type === "pro" ? "Pro" : "Lite"} - digital wedding invitation (1 year)`,
      customerEmail: email,
      successUrl: `${base}/checkout/finish?ref=${encodeURIComponent(ref)}&c=${country}`,
      cancelUrl: `${base}/`,
      locale: country === "my" ? "ms" : country === "ae" ? "ar" : "en",
    });
  } catch (e) {
    const detail = e instanceof Error ? e.message.replace(/^(STRIPE|DODO)_(API|NETWORK)_ERROR:/, "") : "";
    return NextResponse.json(
      { error: { code: "GATEWAY_ERROR", message: `Gagal menghubungi ${useDodo ? "Dodo Payments" : "Stripe"}${detail ? `: ${detail}` : ""}`.slice(0, 220) } },
      { status: 502 },
    );
  }

  const display = formatIntlAmount(price.minor, price.currency);
  const { error } = await db.from("transactions").insert({
    user_id: inv.owner_id,
    invitation_id: inv.id,
    item_type: req.item_type,
    payment_method: "qris",
    voucher_code: null,
    addons_json: { currency: price.currency, [useDodo ? "dodo_session" : "stripe_session"]: session.id, display, by_admin: true },
    base_amount: price.minor,
    discount_amount: 0,
    admin_fee: 0,
    gross_amount: price.minor,
    gateway_provider: useDodo ? "dodo" : "stripe",
    gateway_ref: ref,
    snap_token: null,
    payment_url: session.url,
    status: "pending",
    expires_at: new Date(Date.now() + 23 * 3_600_000).toISOString(),
  });
  if (error) {
    return NextResponse.json({ error: { code: "DB_INSERT_FAILED", message: "Gagal mencatat transaksi." } }, { status: 500 });
  }

  return NextResponse.json({ url: session.url, display, gatewayRef: ref, country }, { status: 201 });
}
