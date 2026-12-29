import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast } from "@/components/landing/home/contrast";
import { parseFromDemo, parseToDemo } from "@/components/landing/home/demoProtocol";
import { LANDING_THEMES, OPENING_THEME_ID } from "@/components/landing/home/landingThemes";
import { THEME_CATALOG } from "@/themes/catalog";
import { THEME_KITS } from "@/themes/kits";
import { THEME_LIST, THEME_REGISTRY } from "@/themes/registry";

const root = join(__dirname, "..");

describe("Halaman depan: warna mengikuti tema", () => {
  it("memuat semua tema dan tema pembuka tersedia", () => {
    expect(LANDING_THEMES.map((t) => t.id).sort()).toEqual(THEME_LIST.map((t) => t.id).sort());
    expect(LANDING_THEMES.some((t) => t.id === OPENING_THEME_ID)).toBe(true);
  });

  it.each(LANDING_THEMES.map((t) => [t.id, t.look] as const))("%s terbaca jelas (WCAG AA)", (_id, look) => {
    for (const bg of [look.base, look.surface]) {
      expect(contrast(look.ink, bg)).toBeGreaterThanOrEqual(7);
      expect(contrast(look.head, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(look.muted, bg)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(look.onDeep, look.deep)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(look.pop, look.deep)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(look.onBtn, look.btn)).toBeGreaterThanOrEqual(4.5);
  });

  it("setiap tema punya sampul kecil yang ringan dan gambar panggung", () => {
    for (const t of LANDING_THEMES) {
      for (const [size, max] of [[240, 40_000], [480, 130_000]] as const) {
        const file = join(root, `public/katalog/mini/${t.id}-${size}.webp`);
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size, file).toBeLessThan(max);
      }
      expect(existsSync(join(root, "public", t.art)), t.art).toBe(true);
    }
  });
});

describe("Katalog tema terpisah dari komponennya", () => {
  it("katalog, registry, dan kit memakai id yang sama", () => {
    expect(Object.keys(THEME_REGISTRY).sort()).toEqual(Object.keys(THEME_CATALOG).sort());
    for (const id of Object.keys(THEME_KITS)) expect(THEME_REGISTRY).toHaveProperty(id);
    for (const t of THEME_LIST) expect(t.Component).toBeTruthy();
  });

  it("halaman depan tidak ikut memuat kode tema di browser", () => {
    const files = [
      "InteractiveLandingClient.tsx",
      "home/Stage.tsx",
      "home/ThemeWall.tsx",
      "home/ThemeRail.tsx",
      "home/GuestMessages.tsx",
      "home/Pricing.tsx",
    ];
    for (const f of files) {
      const src = readFileSync(join(root, "src/components/landing", f), "utf8");
      expect(src, f).not.toMatch(/from "@\/themes\//);
      for (const line of src.split("\n").filter((l) => l.includes("landingThemes\""))) expect(line).toMatch(/^import type /);
    }
  });
});

describe("Pesan antara halaman dan demo", () => {
  const state = { themeId: "celestia-frost", bride: "Citra", groom: "Dimas", date: "2027-05-29", guest: "Rani", photoUrl: null, sound: false };

  it("menerima pesan yang benar", () => {
    expect(parseToDemo({ to: "vowli-demo", type: "state", state })).toEqual({ to: "vowli-demo", type: "state", state });
    expect(parseToDemo({ to: "vowli-demo", type: "go", section: "rsvp" })).toEqual({ to: "vowli-demo", type: "go", section: "rsvp" });
    expect(parseFromDemo({ from: "vowli-demo", type: "ready" })).toEqual({ from: "vowli-demo", type: "ready" });
  });

  it("menolak pesan asing, tanggal rusak, dan foto dari luar perangkat", () => {
    expect(parseToDemo("halo")).toBeNull();
    expect(parseToDemo({ type: "go", section: "rsvp" })).toBeNull();
    expect(parseToDemo({ to: "vowli-demo", type: "go", section: "admin" })).toBeNull();
    expect(parseToDemo({ to: "vowli-demo", type: "state", state: { ...state, date: "besok" } })).toBeNull();
    const parsed = parseToDemo({ to: "vowli-demo", type: "state", state: { ...state, photoUrl: "https://contoh.com/a.jpg" } });
    expect(parsed?.type === "state" && parsed.state.photoUrl).toBeNull();
    expect(parseFromDemo({ from: "lain", type: "ready" })).toBeNull();
  });
});
