import "server-only";
import crypto from "node:crypto";

/**
 * Autentikasi Agent Karyawan Vowli: header `Authorization: Bearer <AGENT_API_KEY>`.
 * Kunci hanya ada di environment server (Vercel). Tanpa AGENT_API_KEY, seluruh
 * endpoint /api/agent/* menolak permintaan.
 */
export function verifyAgentKey(request: Request): boolean {
  const expected = process.env.AGENT_API_KEY ?? "";
  if (expected.length < 32) return false;
  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
