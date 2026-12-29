import { THEME_CATALOG_LIST, type ThemeCatalogEntry } from "@/themes/catalog";
import { THEME_KITS } from "@/themes/kits";
import type { ThemeKit } from "@/themes/kit/types";
import type { InvitationTier } from "@/types/invitation";
import { contrast, luminance, mix, opaque, readable } from "@/components/landing/home/contrast";

/**
 * Data tema untuk halaman depan. Dihitung di server lalu dikirim sebagai data biasa,
 * jadi kode tampilan tema tidak ikut terunduh sampai demo dibuka.
 *
 * `look` = warna seluruh halaman saat tema itu dipilih. Semua pasangan teks/latar
 * dijaga minimal WCAG AA (lihat tests/phase28-landing-stage.test.ts).
 */
export interface LandingLook {
  base: string;
  surface: string;
  ink: string;
  head: string;
  muted: string;
  line: string;
  deep: string;
  onDeep: string;
  pop: string;
  btn: string;
  onBtn: string;
}

export type AirKind = "snow" | "petal" | "leaf" | "mote" | "star";
export type LandingThemeGroup = "lite" | "pro" | "gold" | "minimalis";

export interface LandingTheme {
  id: string;
  name: string;
  description: string;
  tier: InvitationTier;
  group: LandingThemeGroup;
  /** Gambar lanskap untuk panggung. */
  art: string;
  dark: boolean;
  /** Warna dan letak nama di atas gambar sampul kecil. */
  coverInk: string;
  coverTop: number;
  air: { kind: AirKind; colors: string[] };
  look: LandingLook;
}

/** Tema yang tampil pertama kali. */
export const OPENING_THEME_ID = "celestia-frost";

interface RawLook {
  base: string;
  surface: string;
  text: string;
  heading: string;
  muted: string;
  deep: string;
  onDeep: string;
  popOptions: string[];
  btn: string;
}

/** Warna pita sebagian tema terlalu netral untuk satu halaman penuh; pakai warna khasnya. */
const DEEP_OVERRIDE: Readonly<Record<string, string>> = {
  "autumn-mist": "#7E2A20",
  "ulos-toba": "#6E1A1C",
  "pinto-aceh": "#144838",
  "puri-kamboja": "#5E2519",
};

/** Dua tema lama yang belum memakai Theme Kit. */
const LEGACY: Readonly<Record<string, { art: string; coverInk: string; coverTop: number; air: LandingTheme["air"]; raw: RawLook }>> = {
  "moon-navy": {
    art: "/images/demo/moon-navy-scene.webp",
    coverInk: "#FFFFFF",
    coverTop: 32,
    air: { kind: "star", colors: ["#FFF6DC"] },
    raw: {
      base: "#21244F",
      surface: "#2C3064",
      text: "#F6F3EA",
      heading: "#F0DDB4",
      muted: "#C6C9E6",
      deep: "#141746",
      onDeep: "#FFFCF3",
      popOptions: ["#D7BB83"],
      btn: "#D7BB83",
    },
  },
  "midnight-emerald": {
    art: "/images/demo/midnight-emerald-scene.webp",
    coverInk: "#FFFFFF",
    coverTop: 32,
    air: { kind: "mote", colors: ["#F0DDB4"] },
    raw: {
      base: "#0E4440",
      surface: "#15544F",
      text: "#F3F7F1",
      heading: "#F0DDB4",
      muted: "#C3D9D2",
      deep: "#062B28",
      onDeep: "#F7FAF5",
      popOptions: ["#D7BB83"],
      btn: "#D7BB83",
    },
  },
};

function buildLook(raw: RawLook): LandingLook {
  const base = opaque(raw.base);
  const surface = opaque(raw.surface);
  const deep = opaque(raw.deep);
  const ink = readable(raw.text, [base, surface], 7);
  const head = readable(raw.heading, [base, surface], 4.5);
  const pop = raw.popOptions.map(opaque).find((c) => contrast(c, deep) >= 4.5);
  const wantedBtn = contrast(raw.btn, base) >= 3 ? opaque(raw.btn) : head;
  const onWanted = ["#FFFFFF", base, deep].find((c) => contrast(c, wantedBtn) >= 4.5);
  // Warna tengah-tengah (emas tua): gelapkan tombolnya sampai tulisan putih terbaca.
  const btn = onWanted ? wantedBtn : readable(wantedBtn, ["#FFFFFF"], 4.5);
  return {
    base,
    surface,
    ink,
    head,
    muted: readable(raw.muted, [base, surface], 4.5),
    line: mix(base, ink, 0.18),
    deep,
    onDeep: readable(raw.onDeep, [deep], 7),
    pop: pop ?? readable(raw.popOptions[0] ?? raw.onDeep, [deep], 4.5),
    btn,
    onBtn: onWanted ?? "#FFFFFF",
  };
}

function airOf(kit: ThemeKit): LandingTheme["air"] {
  const fx = kit.effects;
  if (fx?.snow) return { kind: "snow", colors: ["#FFFFFF"] };
  if (fx?.leaves) return { kind: "leaf", colors: fx.leaves.colors };
  if (fx?.petals) return { kind: "petal", colors: fx.petals.colors };
  if (fx?.stars) return { kind: "star", colors: [fx.stars.color] };
  if (fx?.lanterns) return { kind: "mote", colors: [fx.lanterns.glow] };
  if (fx?.motes) return { kind: "mote", colors: [fx.motes.color] };
  return { kind: "mote", colors: [kit.palette.onBand] };
}

function toLandingTheme(entry: ThemeCatalogEntry): LandingTheme {
  const kit = THEME_KITS[entry.id];
  const legacy = LEGACY[entry.id];
  const p = kit?.palette;
  const raw: RawLook | undefined = p
    ? {
        base: p.bgSecondary,
        surface: p.surface,
        text: p.text,
        heading: p.heading,
        muted: p.muted,
        deep: DEEP_OVERRIDE[entry.id] ?? p.bandFrom,
        onDeep: p.onBand,
        popOptions: [p.borderAccent, p.buttonSecondary.bg, p.accent, p.primaryLight],
        btn: p.primary,
      }
    : legacy?.raw;
  if (!raw) throw new Error(`Tema "${entry.id}" belum punya warna untuk halaman depan`);
  const look = buildLook(raw);
  return {
    id: entry.id,
    name: entry.name,
    description: entry.description,
    tier: entry.minTier,
    group: entry.category ?? entry.minTier,
    art: kit?.assets.desktop ?? legacy?.art ?? `/katalog/mini/${entry.id}-480.webp`,
    dark: luminance(look.base) < 0.35,
    coverInk: kit ? (kit.living?.coverInk?.heading ?? kit.palette.heading) : (legacy?.coverInk ?? "#FFFFFF"),
    coverTop: kit?.coverStyle === "plaque" ? 44 : (kit?.living?.coverTextTop ?? legacy?.coverTop ?? 33) + 5,
    air: kit ? airOf(kit) : (legacy?.air ?? { kind: "mote", colors: [look.pop] }),
    look,
  };
}

export const LANDING_THEMES: ReadonlyArray<LandingTheme> = THEME_CATALOG_LIST.map(toLandingTheme);
