import { isManualPaymentMode } from "@/lib/payments/mode";
import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import {
  computeCheckoutQuote,
  detectTierViolations,
  validateInvitationPublishReadiness,
  type VoucherRecordForPricing,
} from "@/lib/payments/pricing";
import { getPricingSettings } from "@/lib/payments/pricingSettings";
import { higherTier, parseTier } from "@/lib/tiers";
import type { InvitationTier } from "@/types/invitation";
import { guardVoucherAttempt } from "@/lib/payments/voucherGuard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { checkoutQuoteRequestSchema, parseInvitationContent } from "@/lib/validators";

const LOCAL_LAUNCH20_VOUCHER: VoucherRecordForPricing = {
  code: "LAUNCH20",
  discount_type: "fixed",
  discount_value: 20_000,
  applicable_items: ["pro"],
  max_uses: 1000,
  used_count: 0,
  is_active: true,
  expires_at: null,
};

export async function POST(request: Request) {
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
    const firstMsg = parsed.error.issues[0]?.message ?? "Permintaan estimasi harga tidak valid.";
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: firstMsg } },
      { status: 400 },
    );
  }

  // Mode manual hanya menerima QRIS (tanpa biaya admin VA).
  const req = isManualPaymentMode() ? { ...parsed.data, payment_method: "qris" as const } : parsed.data;

  if (!isSupabaseConfigured()) {
    const voucher =
      req.voucher_code === "LAUNCH20"
        ? LOCAL_LAUNCH20_VOUCHER
        : req.voucher_code
          ? { ...LOCAL_LAUNCH20_VOUCHER, code: req.voucher_code, is_active: false }
          : null;

    const quote = computeCheckoutQuote({
      itemType: req.item_type,
      paymentMethod: req.payment_method,
      addQrCheckin: req.add_qr_checkin,
      voucher,
      prices: (await getPricingSettings()).prices,
    });

    return NextResponse.json(
      {
        quote,
        liteTierIssues: [],
        publishReadinessIssues: [],
      },
      { status: 200 },
    );
  }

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

  let voucherRow: VoucherRecordForPricing | null = null;
  let voucherNotFound = false;
  if (req.voucher_code) {
    // Promo pilihan owner tampil terbuka dan diisi otomatis, jadi bukan percobaan menebak kode.
    if (req.voucher_code !== (await getPricingSettings()).featuredVoucherCode) {
      const limited = await guardVoucherAttempt(request, user.id);
      if (limited) return limited;
    }

    const voucherDb = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createSupabaseAdminClient()
      : supabase;
    const { data: vData } = await voucherDb
      .from("vouchers")
      .select(
        "code, discount_type, discount_value, applicable_items, max_uses, used_count, is_active, expires_at",
      )
      .eq("code", req.voucher_code)
      .maybeSingle();

    if (vData) {
      voucherRow = vData;
    } else {
      voucherNotFound = true;
      voucherRow = {
        code: req.voucher_code,
        discount_type: "fixed",
        discount_value: 1,
        applicable_items: [],
        max_uses: 1,
        used_count: 1,
        is_active: false,
        expires_at: null,
      };
    }
  }

  let existingTier: InvitationTier | undefined;
  let invitationActive = false;
  let alreadyHasQrCheckin = false;
  let isWhitelabelInvitation = false;
  let liteTierIssues: string[] = [];
  let publishReadinessIssues: string[] = [];

  if (req.invitation_id) {
    const { data: inv } = await supabase
      .from("invitations")
      .select("id, tier, status, has_qr_checkin, is_whitelabel, content_json")
      .eq("id", req.invitation_id)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!inv) {
      return NextResponse.json(
        { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
        { status: 404 },
      );
    }

    existingTier = inv.tier;
    invitationActive = inv.status === "active";
    alreadyHasQrCheckin = inv.has_qr_checkin;
    isWhitelabelInvitation = inv.is_whitelabel;

    const content = parseInvitationContent(inv.content_json);
    if (req.item_type === "lite" || req.item_type === "pro" || req.item_type === "gold") {
      liteTierIssues = detectTierViolations(content, higherTier(req.item_type, parseTier(inv.tier)));
    }
    if (req.item_type === "lite" || req.item_type === "pro" || req.item_type === "gold") {
      publishReadinessIssues = validateInvitationPublishReadiness(content);
    }
  }

  const quote = computeCheckoutQuote({
    itemType: req.item_type,
    paymentMethod: req.payment_method,
    addQrCheckin: req.add_qr_checkin,
    alreadyHasQrCheckin,
    existingInvitationTier: existingTier,
    invitationActive,
    isWhitelabelInvitation,
    voucher: voucherRow,
    prices: (await getPricingSettings()).prices,
  });
  if (voucherNotFound) {
    quote.voucherRejectionReason = "Kode promo tidak ditemukan atau sudah tidak aktif.";
  }

  return NextResponse.json(
    {
      quote,
      liteTierIssues,
      publishReadinessIssues,
    },
    { status: 200 },
  );
}
