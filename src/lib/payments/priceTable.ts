import { z } from "zod";
import { PRICING } from "@/lib/constants";

/**
 * Harga yang bisa diubah owner dari /admin → tab "Harga".
 * Aman dipakai di client maupun server (tanpa akses database).
 * Bila database belum berisi pengaturan, harga bawaan di PRICING yang dipakai.
 */
export const EDITABLE_PRICE_KEYS = [
  "LITE_IDR",
  "PRO_IDR",
  "GOLD_IDR",
  "ORDER_BUMP_QR_IDR",
  "RENEW_LITE_IDR",
  "RENEW_PRO_IDR",
  "WO_QUOTA_10_IDR",
  "WO_QUOTA_25_IDR",
] as const;

export type EditablePriceKey = (typeof EDITABLE_PRICE_KEYS)[number];

export type PriceTable = Record<EditablePriceKey, number>;

export const DEFAULT_PRICE_TABLE: PriceTable = {
  LITE_IDR: PRICING.LITE_IDR,
  PRO_IDR: PRICING.PRO_IDR,
  GOLD_IDR: PRICING.GOLD_IDR,
  ORDER_BUMP_QR_IDR: PRICING.ORDER_BUMP_QR_IDR,
  RENEW_LITE_IDR: PRICING.RENEW_LITE_IDR,
  RENEW_PRO_IDR: PRICING.RENEW_PRO_IDR,
  WO_QUOTA_10_IDR: PRICING.WO_QUOTA_10_IDR,
  WO_QUOTA_25_IDR: PRICING.WO_QUOTA_25_IDR,
};

export const PRICE_FIELD_META: ReadonlyArray<{
  key: EditablePriceKey;
  label: string;
  hint: string;
}> = [
  { key: "LITE_IDR", label: "Paket Lite (1 tahun)", hint: "Aktivasi undangan paket Lite" },
  { key: "PRO_IDR", label: "Paket Pro (1 tahun)", hint: "Aktivasi undangan paket Pro" },
  { key: "GOLD_IDR", label: "Paket Gold (1 tahun)", hint: "Aktivasi paket Gold: semua fitur Pro + tema adat" },
  {
    key: "ORDER_BUMP_QR_IDR",
    label: "Tambahan Buku Tamu QR Check-in",
    hint: "Add-on saat aktivasi Lite / Pro",
  },
  { key: "RENEW_LITE_IDR", label: "Perpanjangan Lite +1 tahun", hint: "Untuk undangan Lite" },
  { key: "RENEW_PRO_IDR", label: "Perpanjangan Pro / Gold / WO +1 tahun", hint: "Untuk undangan Pro, Gold & WO" },
  { key: "WO_QUOTA_10_IDR", label: "Paket WO 10 kuota", hint: "Partner Wedding Organizer" },
  { key: "WO_QUOTA_25_IDR", label: "Paket WO 25 kuota", hint: "Partner Wedding Organizer" },
];

/** Batas wajar agar salah ketik (mis. kelebihan nol) tidak lolos. */
export const PRICE_MIN_IDR = 1_000;
export const PRICE_MAX_IDR = 50_000_000;

const priceValueSchema = z
  .number({ invalid_type_error: "Harga harus berupa angka." })
  .int("Harga harus bilangan bulat Rupiah.")
  .min(PRICE_MIN_IDR, `Harga minimal Rp${PRICE_MIN_IDR.toLocaleString("id-ID")}.`)
  .max(PRICE_MAX_IDR, "Harga terlalu besar.");

export const pricingSettingsSchema = z.object({
  prices: z.object({
    LITE_IDR: priceValueSchema,
    PRO_IDR: priceValueSchema,
    GOLD_IDR: priceValueSchema,
    ORDER_BUMP_QR_IDR: priceValueSchema,
    RENEW_LITE_IDR: priceValueSchema,
    RENEW_PRO_IDR: priceValueSchema,
    WO_QUOTA_10_IDR: priceValueSchema,
    WO_QUOTA_25_IDR: priceValueSchema,
  }),
  featured_voucher_code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,32}$/)
    .nullable()
    .default(null),
});

export type PricingSettingsInput = z.infer<typeof pricingSettingsSchema>;

export interface PricingSettings {
  prices: PriceTable;
  featuredVoucherCode: string | null;
}

/**
 * Membaca JSON dari app_settings.value dengan aman: kunci yang hilang / rusak
 * jatuh ke harga bawaan, sehingga checkout tidak pernah memakai harga 0.
 */
export function normalizePricingSettings(raw: unknown): PricingSettings {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const prices = { ...DEFAULT_PRICE_TABLE };

  for (const key of EDITABLE_PRICE_KEYS) {
    const parsed = priceValueSchema.safeParse(source[key]);
    if (parsed.success) prices[key] = parsed.data;
  }

  const rawCode = source.featured_voucher_code;
  const featuredVoucherCode =
    typeof rawCode === "string" && /^[A-Z0-9_-]{3,32}$/.test(rawCode.trim().toUpperCase())
      ? rawCode.trim().toUpperCase()
      : null;

  return { prices, featuredVoucherCode };
}

/** Promo yang ditonjolkan di kartu Pro halaman utama (opsional). */
export interface FeaturedPromo {
  code: string;
  discountIdr: number;
}
