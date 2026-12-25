import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { autoVoucherCandidates } from "@/lib/promo/autoVoucher";
import type { ThemeKit } from "@/themes/kit/types";

const featured = { code: "DISKON20", items: ["pro"] };

describe("Fase 27 — voucher otomatis mengikuti pilihan admin", () => {
  it("promo pilihan admin didahulukan dari kode lama di browser", () => {
    expect(
      autoVoucherCandidates({ urlCode: null, featured, storedCode: "DISKON50", itemType: "pro" }),
    ).toEqual(["DISKON20", "DISKON50"]);
  });

  it("kode di tautan yang sedang dibuka dicoba lebih dulu, tanpa kembar", () => {
    expect(
      autoVoucherCandidates({ urlCode: "TEMAN10", featured, storedCode: "DISKON20", itemType: "pro" }),
    ).toEqual(["TEMAN10", "DISKON20"]);
  });

  it("promo admin tidak dicoba untuk paket yang tidak dicentang", () => {
    expect(
      autoVoucherCandidates({ urlCode: "DISKON20", featured, storedCode: null, itemType: "renew_1y" }),
    ).toEqual([]);
    expect(
      autoVoucherCandidates({
        urlCode: null,
        featured: { code: "DISKON20", items: ["pro", "renew_1y"] },
        storedCode: null,
        itemType: "renew_1y",
      }),
    ).toEqual(["DISKON20"]);
  });

  it("halaman depan tidak lagi menyebarkan kode lama dari browser", () => {
    const src = readFileSync("src/components/landing/InteractiveLandingClient.tsx", "utf8");
    expect(src).not.toMatch(/setAdVoucher\([^;]*readStoredVoucher/);
  });
});

describe("Fase 27 — foto penutup besar di semua tema kit", async () => {
  const kits: ThemeKit[] = [];
  for (const id of readdirSync("src/themes")) {
    if (!existsSync(`src/themes/${id}/theme.config.ts`)) continue;
    const mod = (await import(`../src/themes/${id}/theme.config.ts`)) as Record<string, unknown>;
    for (const v of Object.values(mod)) {
      if (v && typeof v === "object" && "palette" in v && "assets" in v) kits.push(v as ThemeKit);
    }
  }

  it("menemukan semua tema kit", () => {
    expect(kits.length).toBeGreaterThanOrEqual(29);
  });

  it.each(kits.filter((k) => k.assets.photoFrame).map((k) => [k.id, k] as const))(
    "%s: lubang foto minimal 53%% lebar layar, tidak keluar layar, aset ada",
    (_id, kit) => {
      const f = kit.closingFrame!;
      expect(f).toBeDefined();
      const w = f.width * f.zoom;
      expect(w).toBeGreaterThanOrEqual(53);
      expect(w).toBeLessThanOrEqual(72);
      expect(f.zoom).toBeGreaterThanOrEqual(1);
      expect(f.frameBottom).toBeGreaterThan(f.top + f.height);
      expect(existsSync(`public${f.src}`)).toBe(true);
      if (f.mask) expect(existsSync(`public${f.mask}`)).toBe(true);
    },
  );
});
