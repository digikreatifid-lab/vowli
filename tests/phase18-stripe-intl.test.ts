import { describe, expect, it } from "vitest";
import { intlPriceFor, formatIntlAmount, INTL_PRICES } from "@/lib/payments/intlPrices";


describe("harga luar negeri", () => {
  it("harga per negara dan label", () => {
    expect(intlPriceFor("us", "pro")).toEqual({ currency: "usd", minor: 4900 });
    expect(formatIntlAmount(2900, "usd")).toBe("$29");
    expect(formatIntlAmount(12900, "aed")).toBe("AED 129");
    expect(formatIntlAmount(8900, "myr")).toBe("RM89");
  });
  it("Lite aktif naik ke Pro membayar selisih; Gold tidak dijual", () => {
    expect(intlPriceFor("uk", "pro", { activeTier: "lite" })?.minor).toBe(INTL_PRICES.uk.pro - INTL_PRICES.uk.lite);
    expect(intlPriceFor("uk", "gold")).toBeNull();
    expect(intlPriceFor("uk", "renew_1y")).toBeNull();
  });
  it("semua harga >= 1000 satuan terkecil (batas tabel transaksi)", () => {
    for (const p of Object.values(INTL_PRICES)) {
      expect(p.lite).toBeGreaterThanOrEqual(1000);
      expect(p.pro).toBeGreaterThanOrEqual(1000);
    }
  });
});
