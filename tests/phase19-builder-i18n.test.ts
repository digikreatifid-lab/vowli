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
  it("harga SG", () => {
    expect(intlPriceFor("sg", "pro")).toEqual({ currency: "sgd", minor: 2700 });
  });
});

import { makeAuthT, normalizeIntlPhone, authPrefix, authLangFor } from "@/lib/i18n/auth";

describe("auth per negara", () => {
  it("bahasa, awalan, dan terjemah", () => {
    expect(authLangFor("my")).toBe("ms");
    expect(authLangFor("ae")).toBe("ar");
    expect(authLangFor("sg")).toBe("en");
    expect(authPrefix("uk")).toBe("/en");
    expect(authPrefix("id")).toBe("");
    expect(makeAuthT("uk")("Masuk di sini")).toBe("Log in here");
    expect(makeAuthT("id")("Masuk di sini")).toBe("Masuk di sini");
    expect(makeAuthT("my")("Nomor WhatsApp wajib diisi dengan benar, contoh: 081234567890.", { example: "012" })).toContain("012");
    expect(makeAuthT("us")("teks tak dikenal")).toBe("teks tak dikenal");
  });
  it("format nomor WhatsApp internasional", () => {
    expect(normalizeIntlPhone("012-345 6789", "my")).toBe("60123456789");
    expect(normalizeIntlPhone("9123 4567", "sg")).toBe("6591234567");
    expect(normalizeIntlPhone("+44 7123 456789", "uk")).toBe("447123456789");
    expect(normalizeIntlPhone("202-555-0123", "us")).toBe("12025550123");
    expect(normalizeIntlPhone("050 123 4567", "ae")).toBe("971501234567");
    expect(normalizeIntlPhone("12", "my")).toBeNull();
  });
});

import { isActiveMarket } from "@/lib/markets";
describe("pasar aktif", () => {
  it("hanya ID, MY, SG yang dibuka", () => {
    expect(isActiveMarket("my")).toBe(true);
    expect(isActiveMarket("sg")).toBe(true);
    expect(isActiveMarket("id")).toBe(true);
    expect(isActiveMarket("uk")).toBe(false);
    expect(isActiveMarket("us")).toBe(false);
    expect(isActiveMarket("ae")).toBe(false);
  });
});

import { makeDashT, dashLangFor, formatDashDate } from "@/lib/i18n/dashboard";
import { resolveAccountCountry } from "@/lib/accountCountry";
describe("dashboard per negara", () => {
  it("bahasa dan terjemah", () => {
    expect(dashLangFor("my")).toBe("ms");
    expect(dashLangFor("sg")).toBe("en");
    expect(dashLangFor("id")).toBe("id");
    expect(makeDashT("sg")("Keluar")).toBe("Log out");
    expect(makeDashT("my")("Halo, {name}", { name: "Aina" })).toBe("Helo, Aina");
    expect(makeDashT("id")("Keluar")).toBe("Keluar");
    expect(formatDashDate("2027-02-14", "id")).toBeNull();
    expect(formatDashDate("2027-02-14", "sg")).toContain("2027");
  });
  it("negara akun: metadata, cookie, lalu undangan terbaru", () => {
    expect(resolveAccountCountry({ metadataCountry: "my" })).toBe("my");
    expect(resolveAccountCountry({ cookieCountry: "sg" })).toBe("sg");
    expect(resolveAccountCountry({ cookieCountry: "id", latestInvitationCountry: "my" })).toBe("id");
    expect(resolveAccountCountry({ latestInvitationCountry: "my" })).toBe("my");
    expect(resolveAccountCountry({ metadataCountry: "ae" })).toBe("id");
    expect(resolveAccountCountry({})).toBe("id");
  });
});

import { quoteBankFor, swapQuoteForCountry } from "@/lib/quoteBank";
import { applyCountryProfile } from "@/lib/countryProfiles";

describe("kutipan per negara", () => {
  it("setiap negara punya kutipan untuk semua kategori agama", () => {
    for (const c of ["id", "my", "sg"]) {
      for (const rel of ["islam", "kristen", "katolik", "hindu", "buddha", "umum"] as const) {
        expect(quoteBankFor(c)[rel].length).toBeGreaterThan(0);
      }
    }
  });
  it("kutipan bawaan ikut berganti saat negara berganti, kutipan sendiri tidak", () => {
    const base = createStarterInvitationContent({ theme_id: "moon-navy", bride_nick: "A", groom_nick: "B" });
    const my = applyCountryProfile(base, "my");
    expect(my.quote.text).toBe(quoteBankFor("my").islam[0]?.text);
    const sg = applyCountryProfile(base, "sg");
    expect(sg.quote.text).toBe(quoteBankFor("sg").islam[0]?.text);
    const custom = { ...base.quote, text: "Teks sendiri" };
    expect(swapQuoteForCountry(custom, "my").text).toBe("Teks sendiri");
  });
});

import { waPresetsFor, swapWaTemplateForCountry } from "@/lib/waPresets";

describe("pesan WhatsApp per negara", () => {
  it("template bawaan berganti per negara, buatan sendiri tidak", () => {
    const base = createStarterInvitationContent({ theme_id: "moon-navy", bride_nick: "A", groom_nick: "B" });
    expect(applyCountryProfile(base, "my").wa_template.body).toBe(waPresetsFor("my").islami);
    expect(applyCountryProfile(base, "sg").wa_template.body).toBe(waPresetsFor("sg").islami);
    expect(swapWaTemplateForCountry({ preset: "islami" as const, body: "Pesan saya" }, "my").body).toBe("Pesan saya");
  });
  it("semua template memuat token wajib", () => {
    for (const c of ["id", "my", "sg"]) {
      for (const body of Object.values(waPresetsFor(c))) {
        for (const t of ["{{nama_tamu}}", "{{pasangan}}", "{{tanggal}}", "{{link}}"]) expect(body).toContain(t);
      }
    }
  });
});

describe("ganti kategori kutipan", () => {
  it("kutipan bawaan pindah ke kategori baru di bank negara", () => {
    const base = createStarterInvitationContent({ theme_id: "moon-navy", bride_nick: "A", groom_nick: "B", country: "sg" });
    const q = swapQuoteForCountry({ ...base.quote, religion: "kristen" as const }, "sg");
    expect(q.text).toBe(quoteBankFor("sg").kristen[0]?.text);
  });
});

describe("kunci negara", () => {
  it("kamus builder punya teks kunci negara", async () => {
    const { BUILDER_MS } = await import("@/lib/i18n/builder-ms");
    expect(BUILDER_MS["Terkunci"]).toBeTruthy();
  });
});
