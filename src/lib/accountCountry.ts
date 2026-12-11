import { parseCountry, type CountryCode } from "@/lib/countryProfiles";
import { isActiveMarket } from "@/lib/markets";

export const COUNTRY_COOKIE = "vowli_country";

/**
 * Negara akun: dari data akun saat daftar (user_metadata.country), lalu cookie halaman negara
 * yang terakhir dipakai, lalu negara undangan terbaru. Indonesia bila tidak ada.
 */
export function resolveAccountCountry(opts: {
  metadataCountry?: unknown;
  cookieCountry?: string | null;
  latestInvitationCountry?: string | null;
}): CountryCode {
  for (const raw of [opts.metadataCountry, opts.cookieCountry, opts.latestInvitationCountry]) {
    if (typeof raw !== "string" || !raw) continue;
    const c = parseCountry(raw);
    if (c !== "id" && isActiveMarket(c)) return c;
    if (raw === "id") return "id";
  }
  return "id";
}
