import type { CountryCode } from "@/lib/countryProfiles";
import type { InvitationTier } from "@/types/invitation";

export type IntlCurrency = "myr" | "gbp" | "usd" | "aed" | "sgd";

/** Harga luar negeri dalam satuan terkecil (sen/penny/cent/fils). Lite dan Pro saja; Minimalist = Pro. */
export const INTL_PRICES: Record<Exclude<CountryCode, "id">, { currency: IntlCurrency; lite: number; pro: number }> = {
  my: { currency: "myr", lite: 4900, pro: 8900 },
  uk: { currency: "gbp", lite: 2500, pro: 4500 },
  us: { currency: "usd", lite: 2900, pro: 4900 },
  // Harga SG mengikuti rasio MYR saat ini (RM49/89); sesuaikan bila PRD harga baru disetujui.
  sg: { currency: "sgd", lite: 1500, pro: 2700 },
  ae: { currency: "aed", lite: 12900, pro: 22900 },
};

const SYMBOL: Record<IntlCurrency, string> = { myr: "RM", gbp: "£", usd: "$", aed: "AED ", sgd: "S$" };

export function isIntlCountry(c: CountryCode | undefined): c is Exclude<CountryCode, "id"> {
  return c === "my" || c === "uk" || c === "us" || c === "ae" || c === "sg";
}

export function formatIntlAmount(minor: number, currency: IntlCurrency): string {
  const major = minor / 100;
  const text = Number.isInteger(major) ? String(major) : major.toFixed(2);
  return `${SYMBOL[currency]}${text}`;
}

/**
 * Harga yang harus dibayar. Pelanggan yang sudah punya Lite aktif dan naik ke Pro hanya membayar selisih.
 * Mengembalikan null untuk paket yang tidak dijual di luar negeri (Gold, perpanjangan, kuota).
 */
export function intlPriceFor(
  country: Exclude<CountryCode, "id">,
  item: string,
  opts?: { activeTier?: InvitationTier | null },
): { currency: IntlCurrency; minor: number } | null {
  const p = INTL_PRICES[country];
  if (item === "lite") return { currency: p.currency, minor: p.lite };
  if (item === "pro") {
    const minor = opts?.activeTier === "lite" ? p.pro - p.lite : p.pro;
    return { currency: p.currency, minor };
  }
  return null;
}
