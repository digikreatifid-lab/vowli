import { DEFAULT_THEME_ID } from "@/lib/constants";
import {
  createDefaultInvitationContent,
  createStarterInvitationContent,
  parseInvitationContent,
  sanitizeSlug,
} from "@/lib/validators";
import type {
  InvitationContentJSON,
  InvitationStatus,
  InvitationTier,
  RsvpAttendance,
} from "@/types/invitation";

export interface StudioGuestItem {
  id: string;
  name: string;
  is_sent: boolean;
  qr_token?: string;
}

export interface StudioRsvpItem {
  id: string;
  guest_name: string;
  attendance: RsvpAttendance;
  pax: number;
  message: string;
  is_hidden: boolean;
  dietary?: string | null;
  /** Voice note tamu (hanya dibaca pemilik). */
  voice_url?: string | null;
  voice_seconds?: number | null;
  created_at: string;
}

export interface StudioInvitationRecord {
  id: string;
  slug: string;
  theme_id: string;
  tier: InvitationTier;
  status: InvitationStatus;
  is_whitelabel: boolean;
  has_qr_checkin: boolean;
  published_at: string | null;
  expires_at: string | null;
  renewal_count: number;
  updated_at: string;
  content_json: InvitationContentJSON;
  guests: StudioGuestItem[];
  rsvps: StudioRsvpItem[];
}

const LOCAL_INVITATIONS_KEY = "vowli:local-invitations:v5";
const DRAFT_BACKUP_PREFIX = "vowli:draft:v5:";

export interface LocalDraftBackup {
  slug: string;
  theme_id: string;
  content_json: InvitationContentJSON;
  saved_at: string;
}

function populateFloralDemoMedia(content: InvitationContentJSON): InvitationContentJSON {
  content.cover.photo_url = "/images/demo/hero-couple.webp";
  content.couple.bride.photo_url = "/images/demo/bride-portrait.webp";
  content.couple.groom.photo_url = "/images/demo/groom-portrait.webp";
  content.quote.photo_url = "/images/demo/veil-moment.webp";
  content.love_story.photo_url = "/images/demo/garden-arch.webp";
  content.closing.photo_url = "/images/demo/hero-couple.webp";
  content.gallery.photos = [
    "/images/demo/hero-couple.webp",
    "/images/demo/veil-moment.webp",
    "/images/demo/garden-arch.webp",
    "/images/demo/rings-bouquet.webp",
    "/images/demo/bride-portrait.webp",
    "/images/demo/groom-portrait.webp",
  ];
  return content;
}

function createSeedInvitations(): StudioInvitationRecord[] {
  const nowIso = new Date().toISOString();
  const nextYearIso = new Date(Date.now() + 365 * 86_400_000).toISOString();

  const draftContent = populateFloralDemoMedia(
    createDefaultInvitationContent({
      theme_id: "moon-navy",
      hero_date: "2026-12-28",
    }),
  );

  const activeContent = populateFloralDemoMedia(
    createDefaultInvitationContent({
      theme_id: "moon-navy",
      hero_date: "2027-02-14",
    }),
  );
  activeContent.couple.bride.nick = "Citra";
  activeContent.couple.bride.full = "Citra Maharani Putri";
  activeContent.couple.groom.nick = "Dimas";
  activeContent.couple.groom.full = "Dimas Aditya Pratama";
  activeContent.meta.og_title = "Undangan Pernikahan Citra & Dimas";

  return [
    {
      id: "demo",
      slug: "wulan-brian",
      theme_id: "moon-navy",
      tier: "pro",
      status: "draft",
      is_whitelabel: false,
      has_qr_checkin: false,
      published_at: null,
      expires_at: null,
      renewal_count: 0,
      updated_at: nowIso,
      content_json: draftContent,
      guests: [
        { id: "g-1", name: "Bapak Hendra & Keluarga", is_sent: false },
        { id: "g-2", name: "dr. Nadya Kusuma", is_sent: false },
      ],
      rsvps: [],
    },
    {
      id: "demo-active",
      slug: "citra-dimas",
      theme_id: "moon-navy",
      tier: "pro",
      status: "active",
      is_whitelabel: false,
      has_qr_checkin: true,
      published_at: nowIso,
      expires_at: nextYearIso,
      renewal_count: 0,
      updated_at: nowIso,
      content_json: activeContent,
      guests: [
        { id: "g-10", name: "Keluarga Besar Bpk. Rahmat", is_sent: true },
        { id: "g-11", name: "Raka Pradipta", is_sent: false },
      ],
      rsvps: [
        {
          id: "r-1",
          guest_name: "Faris Nugraha",
          attendance: "Hadir",
          pax: 2,
          message: "Selamat menempuh hidup baru Citra & Dimas, semoga langgeng dan bahagia!",
          is_hidden: false,
          created_at: nowIso,
        },
        {
          id: "r-2",
          guest_name: "Nadya Putri",
          attendance: "Ragu",
          pax: 1,
          message: "Semoga seluruh rangkaian acara berjalan lancar hingga hari H.",
          is_hidden: false,
          created_at: nowIso,
        },
      ],
    },
  ];
}

export function loadLocalInvitations(): StudioInvitationRecord[] {
  if (typeof window === "undefined") {
    return createSeedInvitations();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_INVITATIONS_KEY);
    if (!raw) {
      const seeds = createSeedInvitations();
      window.localStorage.setItem(LOCAL_INVITATIONS_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeds = createSeedInvitations();
      window.localStorage.setItem(LOCAL_INVITATIONS_KEY, JSON.stringify(seeds));
      return seeds;
    }
    return parsed.map((item) => {
      const rec = item as Partial<StudioInvitationRecord>;
      return {
        id: String(rec.id || "demo"),
        slug: sanitizeSlug(String(rec.slug || "wulan-brian")) || "wulan-brian",
        theme_id: String(rec.theme_id || DEFAULT_THEME_ID),
        tier: rec.tier === "lite" || rec.tier === "gold" ? rec.tier : "pro",
        status:
          rec.status === "active" || rec.status === "expired" ? rec.status : "draft",
        is_whitelabel: Boolean(rec.is_whitelabel),
        has_qr_checkin: Boolean(rec.has_qr_checkin),
        published_at: typeof rec.published_at === "string" ? rec.published_at : null,
        expires_at: typeof rec.expires_at === "string" ? rec.expires_at : null,
        renewal_count: typeof rec.renewal_count === "number" ? rec.renewal_count : 0,
        updated_at: typeof rec.updated_at === "string" ? rec.updated_at : new Date().toISOString(),
        content_json: parseInvitationContent(rec.content_json),
        guests: Array.isArray(rec.guests) ? (rec.guests as StudioGuestItem[]) : [],
        rsvps: Array.isArray(rec.rsvps) ? (rec.rsvps as StudioRsvpItem[]) : [],
      };
    });
  } catch {
    return createSeedInvitations();
  }
}

export function saveLocalInvitations(list: StudioInvitationRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_INVITATIONS_KEY, JSON.stringify(list));
  } catch {
    // Abaikan kuota penuh localStorage
  }
}

export function createNewLocalInvitation(params?: {
  brideNick?: string;
  groomNick?: string;
  themeId?: string;
  heroDate?: string;
  country?: "id" | "my" | "uk" | "us" | "ae" | "sg";
}): StudioInvitationRecord {
  const list = loadLocalInvitations();
  const nextIndex = list.length + 1;
  const brideNick = params?.brideNick?.trim() || "Alya";
  const groomNick = params?.groomNick?.trim() || "Raka";
  const themeId = params?.themeId || DEFAULT_THEME_ID;
  const id = `local-${Date.now()}`;
  const slug = sanitizeSlug(`${brideNick}-${groomNick}-${nextIndex}`) || `undangan-${nextIndex}`;

  const content = createStarterInvitationContent({
    theme_id: themeId,
    bride_nick: brideNick,
    groom_nick: groomNick,
    hero_date: params?.heroDate,
    country: params?.country,
  });

  const created: StudioInvitationRecord = {
    id,
    slug,
    theme_id: themeId,
    tier: "pro",
    status: "draft",
    is_whitelabel: false,
    has_qr_checkin: false,
    published_at: null,
    expires_at: null,
    renewal_count: 0,
    updated_at: new Date().toISOString(),
    content_json: content,
    guests: [],
    rsvps: [],
  };

  saveLocalInvitations([created, ...list]);
  return created;
}

export function writeDraftBackup(invitationId: string, backup: LocalDraftBackup): void {
  if (typeof window === "undefined") return;
  try {
    // Jangan menyimpan blob: lokal sementara ke cadangan lintas sesi
    const sanitizedPhotos = backup.content_json.gallery.photos.filter(
      (u) => !u.startsWith("blob:"),
    );
    const cleanBackup: LocalDraftBackup = {
      ...backup,
      content_json: {
        ...backup.content_json,
        gallery: {
          ...backup.content_json.gallery,
          photos: sanitizedPhotos,
        },
      },
    };
    window.localStorage.setItem(
      `${DRAFT_BACKUP_PREFIX}${invitationId}`,
      JSON.stringify(cleanBackup),
    );
  } catch {
    // Abaikan error penyimpanan lokal
  }
}

export function readDraftBackup(invitationId: string): LocalDraftBackup | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${DRAFT_BACKUP_PREFIX}${invitationId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalDraftBackup>;
    if (!parsed.slug || !parsed.theme_id || !parsed.saved_at) return null;
    return {
      slug: sanitizeSlug(parsed.slug) || "wulan-brian",
      theme_id: parsed.theme_id,
      content_json: parseInvitationContent(parsed.content_json),
      saved_at: parsed.saved_at,
    };
  } catch {
    return null;
  }
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/**
 * Banner "Pulihkan cadangan lokal" hanya layak muncul bila cadangan benar-benar
 * berisi perubahan yang BELUM ada di server. Cadangan yang isinya sama dengan
 * server (mis. sisa sesi lama, atau jam perangkat lebih cepat dari server)
 * tidak perlu ditawarkan.
 */
export function shouldOfferDraftRecovery(
  backup: LocalDraftBackup,
  server: { slug: string; content_json: InvitationContentJSON; updated_at: string },
): boolean {
  const backupMs = new Date(backup.saved_at).getTime();
  const serverMs = new Date(server.updated_at).getTime();
  if (Number.isNaN(backupMs) || Number.isNaN(serverMs)) return false;
  if (backupMs <= serverMs + 3000) return false;

  const serverContent = {
    ...server.content_json,
    gallery: {
      ...server.content_json.gallery,
      photos: server.content_json.gallery.photos.filter((u) => !u.startsWith("blob:")),
    },
  };
  const sameSlug = backup.slug === server.slug;
  const sameTheme = backup.theme_id === server.content_json.theme_id;
  const sameContent = stableStringify(backup.content_json) === stableStringify(serverContent);
  return !(sameSlug && sameTheme && sameContent);
}

export function clearDraftBackup(invitationId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${DRAFT_BACKUP_PREFIX}${invitationId}`);
  } catch {
    // Abaikan
  }
}
