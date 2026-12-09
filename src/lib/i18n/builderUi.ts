import { BUILDER_EN } from "@/lib/i18n/builder-en";
import { BUILDER_MS } from "@/lib/i18n/builder-ms";

export type BuilderLang = "id" | "en" | "ms";

let current: BuilderLang = "id";

/** Bahasa antarmuka builder mengikuti negara undangan: UK dan Amerika memakai Inggris. */
export function builderLangFor(country: string | undefined): BuilderLang {
  return country === "uk" || country === "us" ? "en" : country === "my" ? "ms" : "id";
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
  let out = current === "id" ? text : ((current === "ms" ? BUILDER_MS : BUILDER_EN)[text] ?? text);
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
