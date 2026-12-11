import { PRICING } from "@/lib/constants";
import { DEFAULT_PRICE_TABLE, type PriceTable } from "@/lib/payments/priceTable";
import { getThemeDefinition } from "@/themes/registry";
import { TIER_LABEL, TIER_RANK, tierAllows } from "@/lib/tiers";
import type {
  InvitationContentJSON,
  InvitationTier,
  PaymentMethodCode,
  TransactionItemType,
  VoucherDiscountType,
} from "@/types/invitation";

export interface VoucherRecordForPricing {
  code: string;
  discount_type: VoucherDiscountType;
  discount_value: number;
  applicable_items: string[];
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  expires_at: string | null;
}

export interface CheckoutLineItem {
  id: string;
  name: string;
  price: number;
  quantity: 1;
}

export interface CheckoutQuoteResult {
  itemType: TransactionItemType;
  paymentMethod: PaymentMethodCode;
  baseAmount: number;
  addonQrAmount: number;
  discountAmount: number;
  adminFee: number;
  grossAmount: number;
  appliedVoucherCode: string | null;
  voucherRejectionReason: string | null;
  itemDetails: CheckoutLineItem[];
  /** True bila ini upgrade paket pada undangan aktif: hanya selisih harga, masa aktif tidak bertambah. */
  isUpgrade: boolean;
}

export interface ComputeQuoteInput {
  itemType: TransactionItemType;
  paymentMethod: PaymentMethodCode;
  addQrCheckin?: boolean;
  alreadyHasQrCheckin?: boolean;
  existingInvitationTier?: InvitationTier;
  /** Undangan sedang aktif: membeli paket yang lebih tinggi berarti upgrade (bayar selisih). */
  invitationActive?: boolean;
  isWhitelabelInvitation?: boolean;
  voucher?: VoucherRecordForPricing | null;
  /** Harga aktif dari /admin → Harga. Kosong = harga bawaan. */
  prices?: PriceTable;
  now?: Date;
}

/**
 * Menghitung rincian harga 100% di sisi server dalam bilangan bulat Rupiah (IDR).
 * Nilai nominal dari client diabaikan sepenuhnya.
 */
export function computeCheckoutQuote(input: ComputeQuoteInput): CheckoutQuoteResult {
  const now = input.now ?? new Date();
  const P = input.prices ?? DEFAULT_PRICE_TABLE;
  let baseAmount = 0;
  let primaryLabel = "";

  const buyingTier =
    input.itemType === "lite" || input.itemType === "pro" || input.itemType === "gold" ? input.itemType : null;
  const isUpgrade = Boolean(
    buyingTier &&
      input.invitationActive &&
      input.existingInvitationTier &&
      TIER_RANK[buyingTier] > TIER_RANK[input.existingInvitationTier],
  );

  switch (input.itemType) {
    case "lite":
      baseAmount = P.LITE_IDR;
      primaryLabel = "Vowli Paket Lite (Aktif 1 Tahun)";
      break;
    case "pro":
      baseAmount = P.PRO_IDR;
      primaryLabel = "Vowli Paket Pro 3D (Aktif 1 Tahun)";
      break;
    case "gold":
      baseAmount = P.GOLD_IDR;
      primaryLabel = "Vowli Paket Gold Adat Nusantara (Aktif 1 Tahun)";
      break;
    case "renew_1y": {
      const isProOrWo =
        input.existingInvitationTier === "pro" ||
        input.existingInvitationTier === "gold" ||
        Boolean(input.isWhitelabelInvitation);
      baseAmount = isProOrWo ? P.RENEW_PRO_IDR : P.RENEW_LITE_IDR;
      primaryLabel = isProOrWo
        ? "Perpanjangan Masa Aktif +1 Tahun (Pro / Gold / WO)"
        : "Perpanjangan Masa Aktif +1 Tahun (Lite)";
      break;
    }
    case "quota_10":
      baseAmount = P.WO_QUOTA_10_IDR;
      primaryLabel = "Paket 10 Kuota WO White-Label";
      break;
    case "quota_25":
      baseAmount = P.WO_QUOTA_25_IDR;
      primaryLabel = "Paket 25 Kuota WO White-Label";
      break;
  }

  if (isUpgrade && buyingTier && input.existingInvitationTier) {
    const priceOf = (t: InvitationTier) => (t === "lite" ? P.LITE_IDR : t === "pro" ? P.PRO_IDR : P.GOLD_IDR);
    baseAmount = Math.max(0, priceOf(buyingTier) - priceOf(input.existingInvitationTier));
    primaryLabel = `Upgrade ke Paket ${TIER_LABEL[buyingTier]} (selisih harga, masa aktif tetap)`;
  }

  const canAttachQrAddon =
    !isUpgrade &&
    (input.itemType === "lite" || input.itemType === "pro" || input.itemType === "gold") &&
    Boolean(input.addQrCheckin) &&
    !input.alreadyHasQrCheckin;

  const addonQrAmount = canAttachQrAddon ? P.ORDER_BUMP_QR_IDR : 0;

  let discountAmount = 0;
  let appliedVoucherCode: string | null = null;
  let voucherRejectionReason: string | null = null;

  if (input.voucher) {
    const v = input.voucher;
    const isExpired = v.expires_at ? new Date(v.expires_at).getTime() <= now.getTime() : false;
    const isExhausted = v.max_uses !== null && v.used_count >= v.max_uses;
    const isApplicable = v.applicable_items.includes(input.itemType);

    if (isUpgrade) {
      voucherRejectionReason = "Kode promo tidak berlaku untuk upgrade paket.";
    } else if (!v.is_active) {
      voucherRejectionReason = "Kode promo sudah tidak aktif.";
    } else if (isExpired) {
      voucherRejectionReason = "Masa berlaku kode promo telah berakhir.";
    } else if (isExhausted) {
      voucherRejectionReason = "Kuota pemakaian kode promo telah habis.";
    } else if (!isApplicable) {
      voucherRejectionReason = "Kode promo tidak berlaku untuk jenis paket ini.";
    } else {
      const rawDiscount =
        v.discount_type === "percent"
          ? Math.floor((baseAmount * v.discount_value) / 100)
          : v.discount_value;

      const maxAllowedDiscount = Math.max(
        0,
        baseAmount + addonQrAmount - PRICING.MIN_GROSS_AMOUNT_IDR,
      );
      discountAmount = Math.min(Math.max(0, rawDiscount), maxAllowedDiscount);
      if (discountAmount > 0) {
        appliedVoucherCode = v.code;
      }
    }
  }

  // QRIS MDR 0,7% ditanggung merchant; Virtual Account membebankan Rp4.440 ke pembeli
  const adminFee = input.paymentMethod === "va" ? PRICING.VA_ADMIN_FEE_IDR : 0;

  const grossAmount = Math.max(
    PRICING.MIN_GROSS_AMOUNT_IDR,
    baseAmount + addonQrAmount - discountAmount + adminFee,
  );

  const itemDetails: CheckoutLineItem[] = [
    {
      id: input.itemType,
      name: primaryLabel,
      price: baseAmount,
      quantity: 1,
    },
  ];

  if (addonQrAmount > 0) {
    itemDetails.push({
      id: "addon_qr_checkin",
      name: "Add-On Buku Tamu + QR Check-in",
      price: addonQrAmount,
      quantity: 1,
    });
  }

  if (discountAmount > 0 && appliedVoucherCode) {
    itemDetails.push({
      id: `voucher_${appliedVoucherCode.toLowerCase()}`,
      name: `Potongan Promo (${appliedVoucherCode})`,
      price: -discountAmount,
      quantity: 1,
    });
  }

  if (adminFee > 0) {
    itemDetails.push({
      id: "va_admin_fee",
      name: "Biaya Layanan Virtual Account",
      price: adminFee,
      quantity: 1,
    });
  }

  return {
    itemType: input.itemType,
    paymentMethod: input.paymentMethod,
    baseAmount,
    addonQrAmount,
    discountAmount,
    adminFee,
    grossAmount,
    appliedVoucherCode,
    voucherRejectionReason,
    itemDetails,
    isUpgrade,
  };
}

/**
 * Memeriksa fitur yang tidak termasuk paket `tier`: tema dengan paket minimal lebih tinggi,
 * serta MP3 kustom / video galeri yang khusus Pro ke atas.
 */
export function detectTierViolations(content: InvitationContentJSON, tier: InvitationTier): string[] {
  const issues: string[] = [];
  const theme = getThemeDefinition(content.theme_id);

  if (!tierAllows(tier, theme.minTier)) {
    issues.push(`Tema "${theme.name}" hanya tersedia pada paket ${TIER_LABEL[theme.minTier]}.`);
  }

  if (tier === "lite") {
    if (content.bgm.enabled && content.bgm.source === "mp3" && content.bgm.custom_mp3_url) {
      issues.push("Musik latar Upload MP3 kustom hanya tersedia pada paket Pro.");
    }

    if (content.sections.gallery && content.gallery.youtube_url?.trim()) {
      issues.push("Video Prewedding YouTube pada galeri hanya tersedia pada paket Pro.");
    }
  }

  return issues;
}

/** Fitur khusus Pro yang terpakai pada draf (untuk checkout paket Lite). */
export function detectLiteTierViolations(content: InvitationContentJSON): string[] {
  return detectTierViolations(content, "lite");
}

/**
 * Memastikan data wajib minimum terisi sebelum undangan diaktifkan (Checkout atau Kuota WO).
 */
export function validateInvitationPublishReadiness(content: InvitationContentJSON): string[] {
  const missing: string[] = [];
  if (!content.couple.bride.nick.trim() || !content.couple.groom.nick.trim()) {
    missing.push("Nama panggilan kedua mempelai wajib diisi.");
  }
  if (!content.couple.bride.full.trim() || !content.couple.groom.full.trim()) {
    missing.push("Nama lengkap kedua mempelai wajib diisi.");
  }
  if (!content.hero_date.trim()) {
    missing.push("Tanggal utama pernikahan wajib diisi.");
  }
  if (!content.events.some((ev) => ev.enabled && ev.venue.trim().length > 0)) {
    missing.push("Minimal satu rangkaian acara aktif beserta nama lokasi wajib diisi.");
  }
  return missing;
}
