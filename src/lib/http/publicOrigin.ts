/**
 * Alamat publik situs (mis. https://vowli.art) untuk membuat URL redirect.
 * Di balik proxy cPanel/Passenger, request.url bisa berisi alamat internal
 * (mis. https://0.0.0.0:3000), jadi urutannya: NEXT_PUBLIC_APP_URL (bila bukan
 * localhost) → header x-forwarded-* / host → origin dari request.
 */
function isInternalHost(host: string): boolean {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  return h === "0.0.0.0" || h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]";
}

export function getPublicOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const u = new URL(configured);
      if (!isInternalHost(u.host)) return u.origin;
    } catch {
      /* abaikan, lanjut ke header */
    }
  }

  const fwdHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = fwdHost || request.headers.get("host")?.trim();
  if (host && !isInternalHost(host)) {
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${proto}://${host}`;
  }

  return new URL(request.url).origin;
}
