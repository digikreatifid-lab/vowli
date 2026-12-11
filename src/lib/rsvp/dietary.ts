import type { InvitationContentJSON } from "@/types/invitation";

export const DIETARY_CHOICES = ["Tanpa pantangan", "Halal", "Vegetarian", "Tanpa daging sapi", "Alergi makanan"] as const;

/** Pilihan makanan di form RSVP: aktif otomatis untuk Malaysia dan Singapura, bisa diatur di builder. */
export function dietaryEnabled(content: InvitationContentJSON): boolean {
  const v = content.meta.rsvp_dietary;
  if (typeof v === "boolean") return v;
  return content.meta.country === "my" || content.meta.country === "sg";
}

/** Menggabungkan pilihan dan catatan menjadi satu teks pendek untuk disimpan. */
export function buildDietaryValue(choice: string, note: string): string | undefined {
  const c = choice === "Tanpa pantangan" ? "" : choice;
  const n = note.trim();
  const out = [c, n].filter(Boolean).join(" - ").slice(0, 160);
  return out || undefined;
}
