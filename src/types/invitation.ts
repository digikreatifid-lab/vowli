// =============================================================================
// Vowli Invitation (v3.0) — Single Source of Truth: InvitationContentJSON
// Kontrak murni antara 9-Tab Studio Builder dan Theme Engine (src/themes/).
// Status komersial (status, tier, expires_at, preview_token) TIDAK disimpan di sini.
// =============================================================================

export type TimezoneCode = "WIB" | "WITA" | "WIT" | "MYT" | "SGT" | "GMT" | "BST" | "GST" | "EST" | "CST" | "MST" | "PST" | "EDT" | "CDT" | "MDT" | "PDT";
export type CoupleOrder = "bride_first" | "groom_first";
export type ReligionCategory = "islam" | "kristen" | "katolik" | "hindu" | "buddha" | "umum";
export type BgmSource = "preset" | "mp3" | "youtube";

export type BgmPresetId =
  | "preset-piano-canon"
  | "preset-acoustic-white"
  | "preset-jawa-modern"
  | "preset-nasheed-soft";

export type LoveStoryAspect = "landscape" | "portrait";
export type VideoAspect = "16:9" | "9:16";
export type WaPresetId = "islami" | "formal" | "santai" | "kristiani";
export type EventSlotId = "akad" | "resepsi" | "ngunduh";
export type RsvpAttendance = "Hadir" | "Ragu" | "Tidak Hadir";

// -----------------------------------------------------------------------------
// 10-Section Invitation Content Sub-Structures
// -----------------------------------------------------------------------------

export interface InvitationMeta {
  og_title: string;
  og_description: string;
  /** Bahasa tampilan undangan untuk tamu. Kosong = Indonesia. */
  lang?: "id" | "en" | "ms" | "ar";
  /** Profil negara yang dipakai pelanggan di builder. Kosong = Indonesia. */
  country?: "id" | "my" | "uk" | "ae" | "us" | "sg";
  /** Tanyakan pilihan makanan di RSVP. Kosong = otomatis (aktif untuk MY dan SG). */
  rsvp_dietary?: boolean;
  /** Izinkan tamu merekam voice note 30 detik di RSVP. Kosong = aktif. */
  rsvp_voice?: boolean;
}

export interface InvitationBgm {
  enabled: boolean;
  source: BgmSource;
  preset: BgmPresetId | null;
  custom_mp3_url: string | null;
  youtube_url: string | null;
  youtube_id: string | null;
  start_seconds: number;
}

export interface InvitationSections {
  quote: boolean;
  brideGroom: boolean;
  events: boolean;
  liveStreaming: boolean;
  loveStory: boolean;
  gallery: boolean;
  gift: boolean;
  rsvp: boolean;
}

export interface InvitationCover {
  label_top: string;
  button_text: string;
  photo_url: string | null;
}

export interface InvitationQuote {
  religion: ReligionCategory;
  text: string;
  ref: string;
  photo_url: string | null;
  /** Bentuk foto di bagian kutipan. Kosong = landscape. */
  photo_shape?: "landscape" | "portrait";
}

export interface CouplePerson {
  nick: string;
  full: string;
  parents: string;
  ig: string;
  photo_url: string | null;
}

export interface InvitationCouple {
  bride: CouplePerson;
  groom: CouplePerson;
}

export interface TurutMengundang {
  enabled: boolean;
  /** Daftar nama dari pihak mempelai wanita (satu baris per nama/keluarga). */
  bride_side: string[];
  /** Daftar nama dari pihak mempelai pria (satu baris per nama/keluarga). */
  groom_side: string[];
  /** Catatan bebas lama (undangan lama); tetap ditampilkan bila diisi. */
  text: string;
}

export interface InvitationEventItem {
  id: EventSlotId;
  enabled: boolean;
  title: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  maps_url: string;
}

export interface LiveStreamingConfig {
  enabled: boolean;
  url: string;
}

export interface LoveStoryChapter {
  title: string;
  body: string;
}

export interface InvitationLoveStory {
  photo_url: string | null;
  photo_aspect: LoveStoryAspect;
  chapters: LoveStoryChapter[];
}

export interface InvitationGallery {
  photos: string[];
  youtube_url: string | null;
  video_aspect: VideoAspect;
}

export interface GiftBankItem {
  bank: string;
  holder: string;
  number: string;
}

export interface PhysicalKadoConfig {
  enabled: boolean;
  name: string;
  address: string;
}

export interface PersonalQrisConfig {
  enabled: boolean;
  image_url: string | null;
}

export interface InvitationGifts {
  banks: GiftBankItem[];
  physical_kado: PhysicalKadoConfig;
  personal_qris: PersonalQrisConfig;
}

export interface InvitationClosing {
  photo_url: string | null;
  text: string;
}

export interface WaTemplateConfig {
  preset: WaPresetId;
  body: string;
}

export interface InvitationContentJSON {
  theme_id: string;
  timezone: TimezoneCode;
  motion_enabled: boolean;
  couple_order: CoupleOrder;
  hero_date: string;
  meta: InvitationMeta;
  bgm: InvitationBgm;
  sections: InvitationSections;
  cover: InvitationCover;
  quote: InvitationQuote;
  couple: InvitationCouple;
  turut_mengundang: TurutMengundang;
  events: InvitationEventItem[];
  live_streaming: LiveStreamingConfig;
  love_story: InvitationLoveStory;
  gallery: InvitationGallery;
  gifts: InvitationGifts;
  closing: InvitationClosing;
  wa_template: WaTemplateConfig;
}

// -----------------------------------------------------------------------------
// Commercial, RBAC & RPC Domain Types (Stored on Table Columns, NOT content_json)
// -----------------------------------------------------------------------------

export type UserRole = "user" | "reseller" | "admin";
export type InvitationTier = "lite" | "pro" | "gold";
export type InvitationStatus = "draft" | "active" | "expired";
export type TransactionItemType = "lite" | "pro" | "gold" | "renew_1y" | "quota_10" | "quota_25";
export type PaymentMethodCode = "qris" | "va";
export type TransactionStatus = "pending" | "paid" | "failed" | "expired" | "refunded";
export type VoucherDiscountType = "fixed" | "percent";
export type QuotaLedgerReason = "purchase" | "activation" | "admin_adjustment" | "refund";

export type RpcErrorCode =
  | "UNAUTHENTICATED"
  | "NOT_A_RESELLER"
  | "INVITATION_NOT_FOUND"
  | "INVITATION_NOT_DRAFT"
  | "INVITATION_NOT_ACTIVE"
  | "RSVP_DISABLED"
  | "QUOTA_INSUFFICIENT"
  | "QUOTA_EXPIRED"
  | "TRANSACTION_NOT_FOUND"
  | "AMOUNT_MISMATCH"
  | "RENEW_REQUIRES_PUBLISHED_INVITATION"
  | "SLUG_RESERVED"
  | "SLUG_LOCKED"
  | "COUPLE_NAME_LOCKED";

export interface ResellerBrandPublic {
  brand_name: string;
  logo_url: string | null;
  wa_number: string | null;
}

export type PublicInvitationPayload =
  | {
      id: string;
      slug: string;
      status: "expired";
      expires_at: string | null;
      content_json: null;
    }
  | {
      id: string;
      slug: string;
      theme_id: string;
      tier: InvitationTier;
      status: "active";
      is_whitelabel: boolean;
      has_qr_checkin: boolean;
      reseller_brand: ResellerBrandPublic | null;
      content_json: InvitationContentJSON;
      published_at: string;
      expires_at: string;
    };

export interface PreviewInvitationPayload {
  id: string;
  slug: string;
  theme_id: string;
  tier: InvitationTier;
  status: InvitationStatus;
  preview_expires_at: string;
  content_json: InvitationContentJSON;
}
