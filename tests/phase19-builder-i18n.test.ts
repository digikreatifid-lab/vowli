import { describe, expect, it } from "vitest";
import { BUILDER_EN } from "@/lib/i18n/builder-en";
import { BUILDER_AR } from "@/lib/i18n/builder-ar";
import { BUILDER_MS } from "@/lib/i18n/builder-ms";
import { bt, setBuilderLang, builderLangFor } from "@/lib/i18n/builderUi";

describe("builder i18n", () => {
  it("memilih bahasa per negara", () => {
    expect(builderLangFor("uk")).toBe("en");
    expect(builderLangFor("us")).toBe("en");
    expect(builderLangFor("my")).toBe("ms");
    expect(builderLangFor("ae")).toBe("ar");
    expect(builderLangFor("id")).toBe("id");
    expect(builderLangFor(undefined)).toBe("id");
  });
  it("menerjemahkan dan mengisi variabel", () => {
    setBuilderLang("en");
    const k = Object.keys(BUILDER_EN).find((x) => x.includes("{n}"))!;
    expect(bt(k, { n: 1, name: "X", code: "A", amount: "1", theme: "T" })).not.toContain("{");
    expect(bt("teks tak dikenal")).toBe("teks tak dikenal");
    setBuilderLang("id");
    expect(bt("Pilih Tema Undangan")).toBe("Pilih Tema Undangan");
  });
  it("semua terjemahan terisi", () => {
    for (const [k, v] of Object.entries(BUILDER_EN)) expect(v.trim().length, k).toBeGreaterThan(0);
  });
  it("Melayu lengkap dan variabel cocok", () => {
    expect(Object.keys(BUILDER_MS)).toEqual(Object.keys(BUILDER_EN));
    const vars = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, v] of Object.entries(BUILDER_MS)) expect(vars(v), k).toBe(vars(k));
    expect(Object.keys(BUILDER_AR)).toEqual(Object.keys(BUILDER_EN));
    for (const [k, v] of Object.entries(BUILDER_AR)) expect(vars(v), k).toBe(vars(k));
    setBuilderLang("ms");
    expect(bt("Kembali")).toBe("Kembali");
    expect(bt("Publikasikan")).toBe("Terbitkan");
    setBuilderLang("id");
  });
});

import { buildDietaryValue, dietaryEnabled } from "@/lib/rsvp/dietary";
import { stripeLocalMethods } from "@/lib/payments/stripe";
import { intlPriceFor } from "@/lib/payments/intlPrices";
import { createStarterInvitationContent } from "@/lib/validators";

describe("MY/SG tambahan", () => {
  it("pilihan makanan", () => {
    expect(buildDietaryValue("Tanpa pantangan", "")).toBeUndefined();
    expect(buildDietaryValue("Halal", "")).toBe("Halal");
    expect(buildDietaryValue("Alergi makanan", "kacang")).toBe("Alergi makanan - kacang");
    const my = createStarterInvitationContent({ theme_id: "moon-navy", bride_nick: "A", groom_nick: "B", country: "sg" });
    expect(dietaryEnabled(my)).toBe(true);
    const id = createStarterInvitationContent({ theme_id: "moon-navy", bride_nick: "A", groom_nick: "B" });
    expect(dietaryEnabled(id)).toBe(false);
  });
  it("metode bayar lokal hanya bila env on", () => {
    delete process.env.STRIPE_LOCAL_METHODS;
    expect(stripeLocalMethods("myr")).toBeNull();
    process.env.STRIPE_LOCAL_METHODS = "on";
    expect(stripeLocalMethods("myr")).toEqual(["card", "fpx", "grabpay"]);
    expect(stripeLocalMethods("sgd")).toEqual(["card", "paynow", "grabpay"]);
    expect(stripeLocalMethods("usd")).toEqual(["card"]);
    delete process.env.STRIPE_LOCAL_METHODS;
  });
  it("harga SG", () => {
    expect(intlPriceFor("sg", "pro")).toEqual({ currency: "sgd", minor: 2700 });
  });
});
