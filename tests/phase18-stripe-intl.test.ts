import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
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

describe("tanda tangan webhook Stripe", () => {
  it("menerima tanda tangan sah, menolak yang salah atau kedaluwarsa", async () => {
    const { verifyStripeSignature } = await import("@/lib/payments/stripe");
    const secret = "whsec_test";
    const body = '{"id":"evt_1"}';
    const t = Math.floor(Date.now() / 1000);
    const sig = crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, secret)).toBe(true);
    expect(verifyStripeSignature(body + "x", `t=${t},v1=${sig}`, secret)).toBe(false);
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, "whsec_other")).toBe(false);
    expect(verifyStripeSignature(body, `t=${t - 1000},v1=${sig}`, secret)).toBe(false);
    expect(verifyStripeSignature(body, null, secret)).toBe(false);
  });
});
