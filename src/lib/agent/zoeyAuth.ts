import "server-only";
import crypto from "node:crypto";

/**
 * Autentikasi Agent Zoey (SEO & GEO): header `Authorization: Bearer <ZOEY_API_KEY>`.
 * Kunci terpisah dari agen lain agar akses Zoey hanya sebatas draf artikel blog.
 * Tanpa ZOEY_API_KEY (minimal 32 karakter), seluruh endpoint /api/agent/artikel menolak permintaan.
 */
export function verifyZoeyKey(request: Request): boolean {
  const expected = process.env.ZOEY_API_KEY ?? "";
  if (expected.length < 32) return false;
  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
