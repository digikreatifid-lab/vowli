import { BUILDER_EN } from "@/lib/i18n/builder-en";
import { BUILDER_MS } from "@/lib/i18n/builder-ms";
import { BUILDER_AR } from "@/lib/i18n/builder-ar";

export type BuilderLang = "id" | "en" | "ms" | "ar";

let current: BuilderLang = "id";

/** Bahasa antarmuka builder mengikuti negara undangan: UK dan Amerika memakai Inggris. */
export function builderLangFor(country: string | undefined): BuilderLang {
  return country === "uk" || country === "us" || country === "sg" ? "en" : country === "my" ? "ms" : country === "ae" ? "ar" : "id";
}

/** Dipanggil di awal render builder; komponen anak membaca bahasa yang sama saat dirender. */
export function setBuilderLang(l: BuilderLang): void {
  current = l;
}

export function getBuilderLang(): BuilderLang {
  return current;
}

/** Kunci = teks Indonesia asli. Teks tanpa terjemahan tampil apa adanya (Indonesia). */
export function bt(text: string, vars?: Record<string, string | number>): string {
  let out = current === "id" ? text : ((current === "ms" ? BUILDER_MS : current === "ar" ? BUILDER_AR : BUILDER_EN)[text] ?? text);
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
