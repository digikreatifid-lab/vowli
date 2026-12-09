import { describe, expect, it } from "vitest";
import { BUILDER_EN } from "@/lib/i18n/builder-en";
import { bt, setBuilderLang, builderLangFor } from "@/lib/i18n/builderUi";

describe("builder i18n", () => {
  it("memilih bahasa per negara", () => {
    expect(builderLangFor("uk")).toBe("en");
    expect(builderLangFor("us")).toBe("en");
    expect(builderLangFor("my")).toBe("id");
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
});
