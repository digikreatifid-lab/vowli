/**
 * Percakapan antara halaman depan dan bingkai demo (/tema/demo) lewat postMessage.
 * Keduanya satu asal (same-origin); pesan dari asal lain selalu diabaikan.
 */

export const DEMO_PATH = "/tema/demo";

export type DemoSection = "cover" | "hero" | "mempelai" | "acara" | "galeri" | "gift" | "rsvp";

export interface DemoState {
  themeId: string;
  bride: string;
  groom: string;
  /** YYYY-MM-DD */
  date: string;
  guest: string;
  /** blob: URL foto milik pengunjung. Tidak pernah diunggah. */
  photoUrl: string | null;
  /** Musik hanya disiapkan saat bingkai terlihat. */
  sound: boolean;
}

export type ToDemo =
  | { to: "vowli-demo"; type: "state"; state: DemoState }
  | { to: "vowli-demo"; type: "go"; section: DemoSection }
  /** Menekan tombol "Buka Undangan" atas nama pengunjung (animasi sampul ikut berjalan). */
  | { to: "vowli-demo"; type: "open" };

export type FromDemo =
  | { from: "vowli-demo"; type: "ready" }
  | { from: "vowli-demo"; type: "shown"; themeId: string }
  | { from: "vowli-demo"; type: "opened" }
  | { from: "vowli-demo"; type: "escape" };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const SECTIONS: ReadonlySet<string> = new Set(["cover", "hero", "mempelai", "acara", "galeri", "gift", "rsvp"]);

function isSection(v: unknown): v is DemoSection {
  return typeof v === "string" && SECTIONS.has(v);
}

export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

function text(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

export function parseToDemo(raw: unknown): ToDemo | null {
  if (!isRecord(raw) || raw.to !== "vowli-demo") return null;
  if (raw.type === "open") return { to: "vowli-demo", type: "open" };
  if (raw.type === "go") {
    return isSection(raw.section) ? { to: "vowli-demo", type: "go", section: raw.section } : null;
  }
  if (raw.type === "state" && isRecord(raw.state)) {
    const s = raw.state;
    if (!isIsoDate(s.date)) return null;
    const photo = typeof s.photoUrl === "string" && s.photoUrl.startsWith("blob:") ? s.photoUrl : null;
    return {
      to: "vowli-demo",
      type: "state",
      state: {
        themeId: text(s.themeId, 60),
        bride: text(s.bride, 30),
        groom: text(s.groom, 30),
        date: s.date,
        guest: text(s.guest, 60),
        photoUrl: photo,
        sound: s.sound === true,
      },
    };
  }
  return null;
}

export function parseFromDemo(raw: unknown): FromDemo | null {
  if (!isRecord(raw) || raw.from !== "vowli-demo") return null;
  if (raw.type === "ready" || raw.type === "opened" || raw.type === "escape") {
    return { from: "vowli-demo", type: raw.type };
  }
  if (raw.type === "shown") return { from: "vowli-demo", type: "shown", themeId: text(raw.themeId, 60) };
  return null;
}
