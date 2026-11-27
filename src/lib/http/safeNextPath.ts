/**
 * Memastikan parameter `next` hanya berupa path internal (mencegah open redirect,
 * termasuk trik `//host`, `/\\host`, dan karakter kontrol).
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value;
}
