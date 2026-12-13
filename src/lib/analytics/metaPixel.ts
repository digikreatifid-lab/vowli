/**
 * Meta (Facebook) Pixel untuk iklan Vowli.
 * Hanya aktif di halaman pemasaran & alur pembeli (beranda, daftar/masuk, dashboard,
 * builder, checkout, partner WO). Halaman undangan tamu, pratinjau, scan, dan /admin
 * TIDAK dilacak agar data tamu pernikahan tidak ikut terkirim ke Meta.
 */
export const META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "1135919392492312").trim();

const TRACKED_PREFIXES = ["/en", "/my", "/ae", "/us", "/sg", "/login", "/register", "/lupa-password", "/atur-password", "/mulai", "/katalog", "/dashboard", "/builder", "/checkout", "/reseller"];

export function isPixelAllowedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  if (pathname === "/") return true;
  return TRACKED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

type FbqFn = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  loaded?: boolean;
  version?: string;
  push?: unknown;
};

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
  }
}

/** Kode stub resmi Meta: antre perintah sampai fbevents.js selesai dimuat. */
export function ensureFbqStub(): FbqFn {
  if (window.fbq) return window.fbq;
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args);
    else n.queue!.push(args);
  } as FbqFn;
  n.push = n;
  n.loaded = true;
  n.version = "2.0";
  n.queue = [];
  window.fbq = n;
  if (!window._fbq) window._fbq = n;
  return n;
}

export type PixelParams = Record<string, string | number | string[]>;

export type PixelEvent =
  | "PageView"
  | "ViewContent"
  | "CompleteRegistration"
  | "InitiateCheckout"
  | "AddToCart"
  | "AddPaymentInfo"
  | "Lead"
  | "Contact"
  | "Purchase";

/** Kirim event standar. Tidak melakukan apa-apa bila Pixel belum aktif di halaman ini. */
export function trackPixel(event: PixelEvent, params?: PixelParams): void {
  if (typeof window === "undefined" || !window.fbq || !META_PIXEL_ID) return;
  try {
    if (params) window.fbq("track", event, params);
    else window.fbq("track", event);
  } catch {
    // abaikan: pelacakan tidak boleh mengganggu pengguna
  }
}

/**
 * Kirim event sekali saja per `eventId` di browser ini (mis. Purchase per nomor transaksi),
 * dengan eventID agar Meta bisa membuang duplikat.
 */
export function trackPixelOnce(
  event: PixelEvent,
  eventId: string,
  params?: Record<string, string | number>,
): void {
  if (typeof window === "undefined" || !window.fbq || !META_PIXEL_ID) return;
  const key = `vowli_px_${event}_${eventId}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.fbq("track", event, params ?? {}, { eventID: `${event}-${eventId}` });
    window.localStorage.setItem(key, "1");
  } catch {
    // abaikan
  }
}
