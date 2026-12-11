import type { InvitationTier } from "@/types/invitation";

/** Urutan paket dari terendah ke tertinggi. Gold = semua fitur Pro + tema adat Nusantara. */
export const TIER_RANK: Readonly<Record<InvitationTier, number>> = { lite: 0, pro: 1, gold: 2 };

export const TIER_LABEL: Readonly<Record<InvitationTier, string>> = {
  lite: "Lite",
  pro: "Pro",
  gold: "Gold",
};

/** true bila paket `tier` boleh memakai sesuatu yang butuh paket minimal `minTier`. */
export function tierAllows(tier: InvitationTier, minTier: InvitationTier): boolean {
  return TIER_RANK[tier] >= TIER_RANK[minTier];
}

/** Buku Tamu / RSVP hanya untuk paket Pro, Gold, dan tema Minimalist (semuanya minimal Pro). */
export function tierHasRsvp(tier: InvitationTier): boolean {
  return tierAllows(tier, "pro");
}

export function higherTier(a: InvitationTier, b: InvitationTier): InvitationTier {
  return TIER_RANK[a] >= TIER_RANK[b] ? a : b;
}

/** Membaca nilai tier dari database/JSON dengan aman (nilai asing dianggap Pro, perilaku lama). */
export function parseTier(raw: unknown): InvitationTier {
  return raw === "lite" || raw === "gold" ? raw : "pro";
}
