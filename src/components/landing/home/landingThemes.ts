import { THEME_CATALOG_LIST, type ThemeCatalogEntry } from "@/themes/catalog";
import { THEME_KITS } from "@/themes/kits";
import type { InvitationTier } from "@/types/invitation";

/**
 * Data tema untuk halaman depan. Dihitung di server lalu dikirim sebagai data biasa,
 * jadi kode tampilan tema tidak ikut terunduh sampai demo dibuka.
 */
export type LandingThemeGroup = "lite" | "pro" | "gold" | "minimalis";

export interface LandingTheme {
  id: string;
  name: string;
  description: string;
  tier: InvitationTier;
  group: LandingThemeGroup;
  /** Warna dan letak nama di atas gambar sampul kecil (persen dari atas). */
  coverInk: string;
  coverTop: number;
}

/**
 * Urutan tema di tiap kelompok pada daftar tema, disusun menurut warna supaya peralihannya halus.
 * Tema baru yang belum terdaftar di sini otomatis tampil paling akhir di kelompoknya.
 */
const THEME_ORDER: ReadonlyArray<string> = [
  "sage-and-shadow",
  "sylvan-mist",
  "seraphine",
  "celestia-frost",
  "serenade-lotus",
  "amethyst-dusk",
  "blue-moon",
  "nocturne-royal",
  "moon-navy",
  "borealis-vow",
  "midnight-emerald",
  "slate-and-silver",
  "noir-and-petal",
  "mauve-noir",
  "monochrome-atelier",
  "sable-and-sand",
  "siger-tapis",
  "keraton-kencana",
  "bundo-suntiang",
  "ulos-toba",
  "songket-sriwijaya",
  "pinto-aceh",
  "balla-kencana",
  "gigi-balang",
  "puri-kamboja",
  "autumn-mist",
  "lumiere-royale",
  "jardin-ivoire",
  "terra-relief",
  "zen-harmony",
  "siger-parahyangan",
];

/** Tema yang tampil pertama kali. */
export const OPENING_THEME_ID = "lumiere-royale";

/** Enam pilihan cepat di bawah formulir nama, sekaligus contoh dari tiap suasana. */
export const QUICK_THEME_IDS: ReadonlyArray<string> = [
  OPENING_THEME_ID,
  "sylvan-mist",
  "moon-navy",
  "keraton-kencana",
  "mauve-noir",
  "amethyst-dusk",
];

/** Dua tema lama yang belum memakai Theme Kit. */
const LEGACY_COVER = { ink: "#FFFFFF", top: 32 };

function toLandingTheme(entry: ThemeCatalogEntry): LandingTheme {
  const kit = THEME_KITS[entry.id];
  return {
    id: entry.id,
    name: entry.name,
    description: entry.description,
    tier: entry.minTier,
    group: entry.category ?? entry.minTier,
    coverInk: kit ? (kit.living?.coverInk?.heading ?? kit.palette.heading) : LEGACY_COVER.ink,
    coverTop: (kit?.coverStyle === "plaque" ? 39 : (kit?.living?.coverTextTop ?? (kit ? 33 : LEGACY_COVER.top))) + 5,
  };
}

function rank(id: string): number {
  const at = THEME_ORDER.indexOf(id);
  return at === -1 ? THEME_ORDER.length : at;
}

export const LANDING_THEMES: ReadonlyArray<LandingTheme> = THEME_CATALOG_LIST.map(toLandingTheme).sort(
  (a, b) => rank(a.id) - rank(b.id),
);
