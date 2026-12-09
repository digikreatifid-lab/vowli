import type { CountryCode } from "@/lib/countryProfiles";

/**
 * Pasar yang dibuka untuk umum. Negara lain (UK, US, UEA) tetap didukung di kode dan
 * undangan lama tetap tampil, tetapi halaman, pilihan, dan tautannya disembunyikan.
 * Untuk membuka lagi, tambahkan kodenya ke daftar ini.
 */
export const ACTIVE_COUNTRIES: ReadonlyArray<CountryCode> = ["id", "my", "sg"];

export function isActiveMarket(c: CountryCode | undefined): boolean {
  return !c || ACTIVE_COUNTRIES.includes(c);
}
