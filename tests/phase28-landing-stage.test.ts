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

const css = readFileSync(join(root, "src/components/landing/home/home.css"), "utf8");

/** Nilai satu token warna dari blok .vh di home.css. */
function token(name: string): string {
  const found = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(css)?.[1];
  if (!found) throw new Error(`Token --${name} tidak ditemukan di home.css`);
  return found;
}

describe("Halaman depan: kipas sampul", () => {
  it("memuat semua tema sekali dan dibuka dengan tema pembuka", () => {
    expect(LANDING_THEMES.map((t) => t.id).sort()).toEqual(THEME_LIST.map((t) => t.id).sort());
    expect(LANDING_THEMES[0]?.id).toBe(OPENING_THEME_ID);
  });

  it("daftar tema di HP: tiap kelompok punya tab, dan batas sampul awal sama di kode dan CSS", () => {
    const src = readFileSync(join(root, "src/components/landing/home/ThemeIndex.tsx"), "utf8");
    for (const group of new Set(LANDING_THEMES.map((t) => t.group))) expect(src).toMatch(new RegExp(`id: "${group}", title: ".+", tab: ".+"`));
    const first = Number(/FIRST_COVERS = (\d+)/.exec(src)?.[1]);
    expect(css).toContain(`[data-all="false"] li:nth-child(n + ${first + 1})`);
  });

  it("setiap tema punya sampul kecil yang ringan dan letak nama yang wajar", () => {
    for (const t of LANDING_THEMES) {
      for (const [size, max] of [[240, 40_000], [480, 130_000]] as const) {
        const file = join(root, `public/katalog/mini/${t.id}-${size}.webp`);
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size, file).toBeLessThan(max);
      }
      expect(t.coverInk, t.id).toMatch(/^#[0-9A-Fa-f]{6}/);
      expect(t.coverTop, t.id).toBeGreaterThan(10);
      expect(t.coverTop, t.id).toBeLessThan(70);
    }
  });

  it("pasangan warna halaman terbaca jelas (WCAG AA)", () => {
    const pairs = [
      ["leaf", "stone"],
      ["leaf", "paper"],
      ["leaf", "moss"],
      ["leaf", "janur"],
      ["soft", "stone"],
      ["soft", "paper"],
      ["paper", "leaf"],
      ["mist", "leaf"],
      ["janur", "leaf"],
    ] as const;
    for (const [fg, bg] of pairs) expect(contrast(token(fg), token(bg)), `${fg} di atas ${bg}`).toBeGreaterThanOrEqual(4.5);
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
      "home/Journey.tsx",
      "home/Fan.tsx",
      "home/ThemeIndex.tsx",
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
