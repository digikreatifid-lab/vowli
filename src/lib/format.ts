import { TIMEZONE_OFFSETS } from "@/lib/constants";
import type {
  CoupleOrder,
  InvitationContentJSON,
  InvitationEventItem,
  TimezoneCode,
} from "@/types/invitation";

/**
 * Format bilangan bulat Rupiah (contoh: 99000 -> "Rp99.000").
 */
export function formatRupiah(amountIdr: number): string {
  const rounded = Math.round(amountIdr);
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));
  return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

/**
 * Menghasilkan urutan nama panggilan mempelai sesuai `couple_order`.
 */
export function formatCoupleNickTitle(
  couple: InvitationContentJSON["couple"],
  order: CoupleOrder,
): string {
  return order === "groom_first"
    ? `${couple.groom.nick} & ${couple.bride.nick}`
    : `${couple.bride.nick} & ${couple.groom.nick}`;
}

/**
 * Format tanggal panjang Bahasa Indonesia (contoh: "2026-12-28" -> "Senin, 28 Desember 2026").
 */
export function formatIndonesianDateLong(isoDate: string, locale: string = "id-ID"): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (Number.isNaN(utcNoon.getTime())) return isoDate;

  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcNoon);
}

/**
 * Render template pesan WhatsApp dengan token {{nama_tamu}}, {{pasangan}}, {{tanggal}}, {{link}}.
 */
export function buildWhatsAppBroadcastMessage(params: {
  templateBody: string;
  guestName: string;
  coupleTitle: string;
  heroDateIso: string;
  baseUrl: string;
  slug: string;
  qrToken?: string | null;
  /** Lokal tanggal pesan: id-ID (bawaan), ms-MY, atau en-GB. */
  dateLocale?: string;
}): string {
  const trimmedBase = params.baseUrl.replace(/\/+$/, "");
  const url = new URL(`${trimmedBase}/${encodeURIComponent(params.slug)}`);
  url.searchParams.set("to", params.guestName.trim());
  if (params.qrToken) {
    url.searchParams.set("g", params.qrToken);
  }

  return params.templateBody
    .replace(/\{\{nama_tamu\}\}/g, params.guestName.trim())
    .replace(/\{\{pasangan\}\}/g, params.coupleTitle)
    .replace(/\{\{tanggal\}\}/g, formatIndonesianDateLong(params.heroDateIso, params.dateLocale))
    .replace(/\{\{link\}\}/g, url.toString());
}

/** true bila teks berupa tanggal YYYY-MM-DD yang benar-benar ada. */
export function isIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  // Date.parse menerima 30 Februari dan menggesernya ke Maret, jadi hasilnya dicocokkan lagi.
  const ms = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === v;
}

/** Sabtu sekitar lima bulan dari sekarang: tanggal contoh yang tidak pernah lewat. YYYY-MM-DD. */
export function sampleEventDate(now: Date): string {
  const d = new Date(now.getTime() + 150 * 86_400_000);
  d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7));
  return d.toISOString().slice(0, 10);
}

/**
 * Menghasilkan tautan Google Calendar akurat berdasarkan zona waktu WIB/WITA/WIT.
 */
export function buildGoogleCalendarUrl(params: {
  event: InvitationEventItem;
  coupleTitle: string;
  timezone: TimezoneCode;
}): string {
  const datePart = params.event.date.replace(/-/g, "");
  const timeMatch = /(\d{1,2})[:.](\d{2})/.exec(params.event.time);
  const startHour = timeMatch ? Math.min(23, Math.max(0, Number(timeMatch[1]))) : 9;
  const startMin = timeMatch ? Math.min(59, Math.max(0, Number(timeMatch[2]))) : 0;

  const offsetHours = Number(TIMEZONE_OFFSETS[params.timezone].utcOffset.slice(0, 3));
  const year = Number(datePart.slice(0, 4)) || 2026;
  const month = Number(datePart.slice(4, 6)) || 12;
  const day = Number(datePart.slice(6, 8)) || 28;

  const startUtcMs =
    Date.UTC(year, month - 1, day, startHour, startMin, 0) - offsetHours * 3600 * 1000;
  const endUtcMs = startUtcMs + 3 * 3600 * 1000;

  const toGCalStamp = (ms: number): string =>
    new Date(ms)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const tzMeta = TIMEZONE_OFFSETS[params.timezone];
  const calendarUrl = new URL("https://calendar.google.com/calendar/render");
  calendarUrl.searchParams.set("action", "TEMPLATE");
  calendarUrl.searchParams.set("text", `${params.event.title} — ${params.coupleTitle}`);
  calendarUrl.searchParams.set("dates", `${toGCalStamp(startUtcMs)}/${toGCalStamp(endUtcMs)}`);
  calendarUrl.searchParams.set(
    "location",
    [params.event.venue, params.event.address].filter(Boolean).join(", "),
  );
  calendarUrl.searchParams.set(
    "details",
    `Undangan Pernikahan ${params.coupleTitle} (${params.event.time} ${tzMeta.label})`,
  );

  return calendarUrl.toString();
}

/**
 * Menormalkan nomor WhatsApp Indonesia ke format 62xxxxxxxxxx.
 * Menerima 08xx, 8xx, 62xx, atau +62xx (spasi/tanda hubung diabaikan).
 * Mengembalikan null bila bukan nomor seluler Indonesia yang masuk akal (9 sampai 13 digit setelah 62).
 */
export function normalizeIndonesianPhone(raw: string): string | null {
  let d = raw.replace(/[^0-9]/g, "");
  if (d.startsWith("0")) d = `62${d.slice(1)}`;
  else if (d.startsWith("8")) d = `62${d}`;
  if (!d.startsWith("628")) return null;
  const rest = d.length - 2;
  if (rest < 9 || rest > 13) return null;
  return d;
}

/**
 * Mengubah isian Instagram (link, @username, atau username saja) menjadi tautan profil.
 * Hanya menerima domain instagram.com; selain itu mengembalikan null.
 */
export function resolveInstagram(input: string): { url: string; handle: string } | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  let candidate = raw;
  if (/^(https?:\/\/)?([a-z0-9-]+\.)*(instagram\.com|instagr\.am)(\/|$)/i.test(raw)) {
    const path = raw.replace(/^(https?:\/\/)?([a-z0-9-]+\.)*(instagram\.com|instagr\.am)\/?/i, "");
    candidate = path.split(/[/?#]/)[0] ?? "";
  } else if (/[\/:]/.test(raw)) {
    return null;
  }
  const handle = candidate.replace(/^@/, "").trim();
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return null;
  if (["p", "reel", "reels", "stories", "explore", "accounts"].includes(handle.toLowerCase())) return null;
  return { url: `https://www.instagram.com/${handle}/`, handle };
}
