import { describe, expect, it } from "vitest";
import { computeCheckoutQuote, detectTierViolations } from "@/lib/payments/pricing";
import { DEFAULT_PRICE_TABLE, normalizePricingSettings } from "@/lib/payments/priceTable";
import { higherTier, parseTier, tierAllows } from "@/lib/tiers";
import { createDefaultInvitationContent } from "@/lib/validators";
import { THEME_LIST } from "@/themes/registry";

const ADAT_THEME_IDS = [
  "keraton-kencana",
  "gigi-balang",
  "bundo-suntiang",
  "ulos-toba",
  "puri-kamboja",
  "siger-parahyangan",
  "songket-sriwijaya",
  "balla-kencana",
  "pinto-aceh",
  "siger-tapis",
];

describe("Fase 9 — Paket Gold (tema adat Nusantara)", () => {
  it("menandai tepat 10 tema adat sebagai Gold", () => {
    const gold = THEME_LIST.filter((t) => t.minTier === "gold").map((t) => t.id);
    expect(gold.sort()).toEqual([...ADAT_THEME_IDS].sort());
  });

  it("menghitung harga Gold Rp125.000, add-on QR, dan perpanjangan ikut tarif Pro", () => {
    const gold = computeCheckoutQuote({ itemType: "gold", paymentMethod: "qris" });
    expect(gold.grossAmount).toBe(125_000);

    const goldQr = computeCheckoutQuote({ itemType: "gold", paymentMethod: "qris", addQrCheckin: true });
    expect(goldQr.grossAmount).toBe(125_000 + DEFAULT_PRICE_TABLE.ORDER_BUMP_QR_IDR);

    const renewGold = computeCheckoutQuote({
      itemType: "renew_1y",
      paymentMethod: "qris",
      existingInvitationTier: "gold",
    });
    expect(renewGold.grossAmount).toBe(DEFAULT_PRICE_TABLE.RENEW_PRO_IDR);
  });

  it("memakai harga Gold dari admin, dan harga bawaan bila pengaturan lama belum punya GOLD_IDR", () => {
    expect(normalizePricingSettings({ PRO_IDR: 99_000 }).prices.GOLD_IDR).toBe(125_000);
    const custom = normalizePricingSettings({ GOLD_IDR: 150_000 }).prices;
    expect(computeCheckoutQuote({ itemType: "gold", paymentMethod: "qris", prices: custom }).grossAmount).toBe(150_000);
  });

  it("memblokir tema adat untuk paket Pro dan Lite, mengizinkan untuk Gold", () => {
    const draft = createDefaultInvitationContent({ theme_id: "ulos-toba" });
    expect(detectTierViolations(draft, "pro")[0]).toContain("paket Gold");
    expect(detectTierViolations(draft, "lite").length).toBeGreaterThanOrEqual(1);
    expect(detectTierViolations(draft, "gold")).toEqual([]);

    const proDraft = createDefaultInvitationContent({ theme_id: "blue-moon" });
    expect(detectTierViolations(proDraft, "pro")).toEqual([]);
    expect(detectTierViolations(proDraft, "gold")).toEqual([]);
  });

  it("urutan paket lite < pro < gold", () => {
    expect(tierAllows("gold", "pro")).toBe(true);
    expect(tierAllows("pro", "gold")).toBe(false);
    expect(higherTier("gold", "lite")).toBe("gold");
    expect(higherTier("lite", "pro")).toBe("pro");
    expect(parseTier("gold")).toBe("gold");
    expect(parseTier("aneh")).toBe("pro");
  });
});
