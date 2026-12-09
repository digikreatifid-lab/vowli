import { describe, expect, it } from "vitest";
import { computeCheckoutQuote } from "@/lib/payments/pricing";
import { DEFAULT_PRICE_TABLE as P } from "@/lib/payments/priceTable";

describe("upgrade paket pada undangan aktif", () => {
  it("Lite aktif ke Pro hanya membayar selisih", () => {
    const q = computeCheckoutQuote({
      itemType: "pro",
      paymentMethod: "qris",
      existingInvitationTier: "lite",
      invitationActive: true,
    });
    expect(q.isUpgrade).toBe(true);
    expect(q.baseAmount).toBe(P.PRO_IDR - P.LITE_IDR);
  });
  it("Pro aktif ke Gold membayar selisih; voucher dan add-on QR ditolak", () => {
    const q = computeCheckoutQuote({
      itemType: "gold",
      paymentMethod: "qris",
      existingInvitationTier: "pro",
      invitationActive: true,
      addQrCheckin: true,
      voucher: {
        code: "X",
        discount_type: "percent",
        discount_value: 50,
        applicable_items: ["gold"],
        max_uses: null,
        used_count: 0,
        is_active: true,
        expires_at: null,
      },
    });
    expect(q.baseAmount).toBe(P.GOLD_IDR - P.PRO_IDR);
    expect(q.addonQrAmount).toBe(0);
    expect(q.discountAmount).toBe(0);
    expect(q.voucherRejectionReason).toBeTruthy();
  });
  it("draf atau kedaluwarsa tetap bayar harga penuh", () => {
    const q = computeCheckoutQuote({ itemType: "pro", paymentMethod: "qris", existingInvitationTier: "lite", invitationActive: false });
    expect(q.isUpgrade).toBe(false);
    expect(q.baseAmount).toBe(P.PRO_IDR);
  });
});
