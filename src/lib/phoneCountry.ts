export type PhoneCountry = "id" | "my" | "sg" | "uk" | "us" | "ae";

/** Tebak negara dari awalan nomor telepon (format internasional atau 08...). */
export function countryFromPhone(raw: string | null | undefined): PhoneCountry {
  const d = (raw ?? "").replace(/[^0-9]/g, "");
  if (!d) return "id";
  if (d.startsWith("60")) return "my";
  if (d.startsWith("65")) return "sg";
  if (d.startsWith("971")) return "ae";
  if (d.startsWith("44")) return "uk";
  if (d.startsWith("1") && d.length === 11) return "us";
  return "id";
}

export const COUNTRY_CHIP: Record<PhoneCountry, string> = {
  id: "Indonesia",
  my: "Malaysia",
  sg: "Singapura",
  uk: "Inggris",
  us: "AS",
  ae: "UEA",
};
