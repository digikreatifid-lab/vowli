import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { contrast } from "@/components/landing/home/contrast";
import { parseFromDemo, parseToDemo } from "@/components/landing/home/demoProtocol";
import { LANDING_THEMES, OPENING_THEME_ID, QUICK_THEME_IDS } from "@/components/landing/home/landingThemes";
import { Pricing } from "@/components/landing/home/Pricing";
import { isIsoDate, sampleEventDate } from "@/lib/format";
import { DEFAULT_PRICE_TABLE, type FeaturedPromo } from "@/lib/payments/priceTable";
import { createStarterInvitationContent } from "@/lib/validators";
import { THEME_CATALOG } from "@/themes/catalog";
import { THEME_KITS } from "@/themes/kits";
import { THEME_LIST, THEME_REGISTRY } from "@/themes/registry";

const root = join(__dirname, "..");

const css = readFileSync(join(root, "src/components/landing/home/home.css"), "utf8");

/** Nilai satu token warna dari blok .vk di home.css. */
function token(name: string): string {
  const found = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(css)?.[1];
  if (!found) throw new Error(`Token --${name} tidak ditemukan di home.css`);
  return found;
}

describe("Halaman depan: sampul dan warna", () => {
  it("memuat semua tema sekali, termasuk tema pembuka dan pilihan cepat", () => {
    const ids = LANDING_THEMES.map((t) => t.id);
    expect([...ids].sort()).toEqual(THEME_LIST.map((t) => t.id).sort());
    expect(QUICK_THEME_IDS[0]).toBe(OPENING_THEME_ID);
    expect(new Set(QUICK_THEME_IDS).size).toBe(6);
    for (const id of QUICK_THEME_IDS) expect(ids).toContain(id);
  });

  it("daftar tema: tiap kelompok punya tab, jadi tidak ada tema yang tersembunyi", () => {
    const src = readFileSync(join(root, "src/components/landing/home/ThemePicker.tsx"), "utf8");
    for (const group of new Set(LANDING_THEMES.map((t) => t.group))) expect(src).toMatch(new RegExp(`id: "${group}", label: ".+"`));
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
      ["ink", "paper"],
      ["ink", "petal"],
      ["wine", "paper"],
      ["wine", "petal"],
      ["wine", "blush"],
      ["soft", "paper"],
      ["soft", "petal"],
      ["yes", "paper"],
      ["paper", "wine"],
      ["paper", "wine-up"],
      ["paper", "ink"],
      ["blush", "wine"],
      ["blush", "wine-deep"],
      ["dusk", "ink"],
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
      "home/Cover.tsx",
      "home/GuestPanels.tsx",
      "home/PhonePreview.tsx",
      "home/Pricing.tsx",
      "home/ThemePicker.tsx",
    ];
    for (const f of files) {
      const src = readFileSync(join(root, "src/components/landing", f), "utf8");
      expect(src, f).not.toMatch(/from "@\/themes\//);
      for (const line of src.split("\n").filter((l) => l.includes("landingThemes\""))) expect(line).toMatch(/^import type /);
    }
  });
});

describe("Pesan antara halaman dan demo", () => {
  const state = { themeId: "celestia-frost", bride: "Citra", groom: "Dimas", date: "2027-05-29", guest: "Rani", sound: false };

  it("menerima pesan yang benar", () => {
    expect(parseToDemo({ to: "vowli-demo", type: "state", state })).toEqual({ to: "vowli-demo", type: "state", state });
    expect(parseToDemo({ to: "vowli-demo", type: "go", section: "rsvp" })).toEqual({ to: "vowli-demo", type: "go", section: "rsvp" });
    expect(parseFromDemo({ from: "vowli-demo", type: "ready" })).toEqual({ from: "vowli-demo", type: "ready" });
  });

  it("menolak pesan asing dan tanggal rusak", () => {
    expect(parseToDemo("halo")).toBeNull();
    expect(parseToDemo({ type: "go", section: "rsvp" })).toBeNull();
    expect(parseToDemo({ to: "vowli-demo", type: "go", section: "admin" })).toBeNull();
    expect(parseToDemo({ to: "vowli-demo", type: "state", state: { ...state, date: "besok" } })).toBeNull();
    expect(parseFromDemo({ from: "lain", type: "ready" })).toBeNull();
  });
});

describe("Tanggal dari halaman depan ikut ke draf", () => {
  it("draf baru memakai tanggal yang diisi, di sampul dan semua acara", () => {
    const c = createStarterInvitationContent({ hero_date: "2027-08-21" });
    expect(c.hero_date).toBe("2027-08-21");
    for (const ev of c.events) expect(ev.date).toBe("2027-08-21");
  });

  it("tanggal yang tidak ada di kalender ditolak", () => {
    expect(isIsoDate("2028-02-29")).toBe(true);
    for (const bad of ["2027-02-29", "2027-02-30", "2027-13-01", "besok", "", undefined]) expect(isIsoDate(bad)).toBe(false);
  });

  it("tanpa tanggal, contohnya selalu hari Sabtu yang belum lewat", () => {
    for (const now of ["2026-12-31T04:00:00Z", "2028-02-28T23:30:00Z"]) {
      const date = sampleEventDate(new Date(now));
      expect(isIsoDate(date)).toBe(true);
      expect(Date.parse(date)).toBeGreaterThan(Date.parse(now));
      expect(new Date(`${date}T12:00:00Z`).getUTCDay()).toBe(6);
    }
    expect(Date.parse(createStarterInvitationContent({}).hero_date)).toBeGreaterThan(Date.now());
  });
});

describe("Harga di halaman depan mengikuti admin", () => {
  // Vitest memakai JSX klasik, sedangkan Next.js menyediakan React otomatis.
  beforeAll(() => void vi.stubGlobal("React", React));

  const render = (featuredPromo: FeaturedPromo | null) =>
    renderToStaticMarkup(
      React.createElement(Pricing, {
        prices: { ...DEFAULT_PRICE_TABLE, LITE_IDR: 45_000, PRO_IDR: 99_000, GOLD_IDR: 149_000 },
        featuredPromo,
        themeCount: 31,
        goldCount: 10,
        liteCount: 4,
        hrefFor: (tier) => `/mulai?tier=${tier}`,
        woOpen: false,
        onWoToggle: () => undefined,
      }),
    ).replace(/\u00a0/g, " ");

  it("promo pilihan admin memotong harga Pro dan menyebut kodenya", () => {
    const html = render({ code: "DISKON20", discountIdr: 20_000 });
    for (const text of ["45.000", "79.000", "99.000", "149.000", "DISKON20", "21 tema", "10 tema adat"]) expect(html).toContain(text);
  });

  it("tanpa promo, harga Pro tampil penuh tanpa coretan", () => {
    const html = render(null);
    expect(html).toContain("99.000");
    expect(html).not.toContain("<s>");
    expect(html).not.toContain("DISKON");
  });
});
