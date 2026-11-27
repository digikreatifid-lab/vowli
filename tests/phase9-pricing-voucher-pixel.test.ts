import { describe, expect, it } from "vitest";
import { isPixelAllowedPath } from "@/lib/analytics/metaPixel";
import { computeCheckoutQuote } from "@/lib/payments/pricing";
import {
  DEFAULT_PRICE_TABLE,
  normalizePricingSettings,
  pricingSettingsSchema,
} from "@/lib/payments/priceTable";

describe("Fase 9 — harga dari /admin, voucher, Meta Pixel", () => {
  it("harga yang diatur owner dipakai checkout, bukan harga bawaan", () => {
    const prices = { ...DEFAULT_PRICE_TABLE, LITE_IDR: 59_000, ORDER_BUMP_QR_IDR: 25_000 };
    const quote = computeCheckoutQuote({
      itemType: "lite",
      paymentMethod: "qris",
      addQrCheckin: true,
      prices,
    });
    expect(quote.baseAmount).toBe(59_000);
    expect(quote.addonQrAmount).toBe(25_000);
    expect(quote.grossAmount).toBe(84_000);
  });

  it("JSON pengaturan rusak / kosong jatuh ke harga bawaan", () => {
    expect(normalizePricingSettings(null).prices).toEqual(DEFAULT_PRICE_TABLE);
    const s = normalizePricingSettings({ PRO_IDR: "abc", LITE_IDR: 0, RENEW_PRO_IDR: 45_000 });
    expect(s.prices.PRO_IDR).toBe(DEFAULT_PRICE_TABLE.PRO_IDR);
    expect(s.prices.LITE_IDR).toBe(DEFAULT_PRICE_TABLE.LITE_IDR);
    expect(s.prices.RENEW_PRO_IDR).toBe(45_000);
    expect(s.featuredVoucherCode).toBeNull();
  });

  it("validasi admin menolak harga di bawah Rp1.000 atau pecahan", () => {
    const bad = pricingSettingsSchema.safeParse({
      prices: { ...DEFAULT_PRICE_TABLE, PRO_IDR: 500 },
      featured_voucher_code: null,
    });
    expect(bad.success).toBe(false);
    const frac = pricingSettingsSchema.safeParse({
      prices: { ...DEFAULT_PRICE_TABLE, PRO_IDR: 99_000.5 },
    });
    expect(frac.success).toBe(false);
    const ok = pricingSettingsSchema.safeParse({
      prices: DEFAULT_PRICE_TABLE,
      featured_voucher_code: "hemat10",
    });
    expect(ok.success && ok.data.featured_voucher_code).toBe("HEMAT10");
  });

  it("voucher persen dihitung dari harga baru, voucher mati ditolak", () => {
    const prices = { ...DEFAULT_PRICE_TABLE, PRO_IDR: 120_000 };
    const base = {
      code: "HEMAT10",
      discount_type: "percent" as const,
      discount_value: 10,
      applicable_items: ["pro", "lite"],
      max_uses: null,
      used_count: 0,
      is_active: true,
      expires_at: null,
    };
    const ok = computeCheckoutQuote({ itemType: "pro", paymentMethod: "qris", prices, voucher: base });
    expect(ok.discountAmount).toBe(12_000);
    expect(ok.grossAmount).toBe(108_000);

    const off = computeCheckoutQuote({
      itemType: "pro",
      paymentMethod: "qris",
      prices,
      voucher: { ...base, is_active: false },
    });
    expect(off.discountAmount).toBe(0);
    expect(off.voucherRejectionReason).toMatch(/tidak aktif/);
  });

  it("Pixel hanya aktif di halaman pemasaran & alur pembeli, tidak di undangan tamu", () => {
    for (const p of ["/", "/register", "/login", "/dashboard", "/builder/abc", "/checkout/manual/VWL-1", "/reseller"]) {
      expect(isPixelAllowedPath(p)).toBe(true);
    }
    for (const p of ["/citra-dimas", "/preview/citra-dimas", "/scan/123", "/admin", "/builderx", null]) {
      expect(isPixelAllowedPath(p)).toBe(false);
    }
  });
});
