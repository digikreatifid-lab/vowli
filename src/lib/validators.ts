import { applyCountryProfile, type CountryCode } from "@/lib/countryProfiles";
import { sampleEventDate } from "@/lib/format";
import { z } from "zod";
import {
  DEFAULT_THEME_ID,
  LIFECYCLE_LIMITS,
  MEDIA_LIMITS,
  QUOTE_BANK,
  RESERVED_SLUGS,
  WA_PRESETS,
} from "@/lib/constants";
import type {
  InvitationContentJSON,
  VideoAspect,
} from "@/types/invitation";

// -----------------------------------------------------------------------------
// 1. Primitive Sanitizers & Helpers
// -----------------------------------------------------------------------------

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_URL_EXTRACT_REGEX =
  /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_FORMAT_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .trim();
}

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function extractYoutubeId(rawUrlOrId: string | null | undefined): string | null {
  if (!rawUrlOrId) return null;
  const trimmed = rawUrlOrId.trim();
  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }
  const match = YOUTUBE_URL_EXTRACT_REGEX.exec(trimmed);
  return match?.[1] ?? null;
}

export function detectVideoAspectFromUrl(
  url: string | null | undefined,
  currentAspect: VideoAspect = "16:9",
): VideoAspect {
  if (url && url.includes("/shorts/")) {
    return "9:16";
  }
  return currentAspect;
}

const SAFE_STATIC_DEMO_PATH_REGEX =
  /^\/images\/(?:demo|landing)\/[a-z0-9-]+\.(?:webp|png|jpg)$/;

export function isSafeMediaUrl(url: string): boolean {
  if (SAFE_STATIC_DEMO_PATH_REGEX.test(url)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:") {
      return true;
    }
    if (
      process.env.NODE_ENV !== "production" &&
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// -----------------------------------------------------------------------------
// 2. Atomic Zod Schemas
// -----------------------------------------------------------------------------

export const slugSchema = z
  .string()
  .trim()
  .min(3, "Slug URL minimal 3 karakter.")
  .max(80, "Slug URL maksimal 80 karakter.")
  .regex(SLUG_FORMAT_REGEX, "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).")
  .refine((slug) => !RESERVED_SLUGS.has(slug), {
    message: "Slug ini dicadangkan oleh sistem. Gunakan kombinasi nama lain.",
  });

export const mediaUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL media terlalu panjang.")
  .refine(isSafeMediaUrl, {
    message: "URL media wajib menggunakan protokol HTTPS yang valid.",
  });

export const optionalHttpsUrlSchema = z
  .string()
  .trim()
  .max(2048, "Tautan terlalu panjang.")
  .refine(
    (val) => {
      if (val === "") return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Masukkan tautan http:// atau https:// yang valid." },
  );

export const isoDateSchema = z
  .string()
  .trim()
  .regex(ISO_DATE_REGEX, "Format tanggal wajib YYYY-MM-DD.");

export const timezoneSchema = z.enum(["WIB", "WITA", "WIT", "MYT", "SGT", "GMT", "BST", "GST", "EST", "CST", "MST", "PST", "EDT", "CDT", "MDT", "PDT"]);
export const coupleOrderSchema = z.enum(["bride_first", "groom_first"]);
export const religionCategorySchema = z.enum([
  "islam",
  "kristen",
  "katolik",
  "hindu",
  "buddha",
  "umum",
]);
export const bgmSourceSchema = z.enum(["preset", "mp3", "youtube"]);
export const bgmPresetSchema = z.enum([
  "preset-piano-canon",
  "preset-acoustic-white",
  "preset-jawa-modern",
  "preset-nasheed-soft",
]);
export const loveStoryAspectSchema = z.enum(["landscape", "portrait"]);
export const videoAspectSchema = z.enum(["16:9", "9:16"]);
export const waPresetSchema = z.enum(["islami", "formal", "santai", "kristiani"]);
export const eventSlotIdSchema = z.enum(["akad", "resepsi", "ngunduh"]);
export const rsvpAttendanceSchema = z.enum(["Hadir", "Ragu", "Tidak Hadir"]);

// -----------------------------------------------------------------------------
// 3. 10-Section InvitationContentJSON Schema (Compile-Locked)
// -----------------------------------------------------------------------------

export const invitationMetaSchema = z.object({
  og_title: z.string().max(120, "Judul Open Graph maksimal 120 karakter."),
  og_description: z.string().max(240, "Deskripsi Open Graph maksimal 240 karakter."),
  lang: z.enum(["id", "en", "ms", "ar"]).optional(),
  country: z.enum(["id", "my", "uk", "ae", "us", "sg"]).optional(),
  rsvp_dietary: z.boolean().optional(),
  rsvp_voice: z.boolean().optional(),
});

export const invitationBgmSchema = z.object({
  enabled: z.boolean(),
  source: bgmSourceSchema,
  preset: bgmPresetSchema.nullable(),
  custom_mp3_url: mediaUrlSchema.nullable(),
  youtube_url: z.string().max(500).nullable(),
  youtube_id: z.string().regex(YOUTUBE_ID_REGEX, "ID video YouTube tidak valid.").nullable(),
  start_seconds: z.number().int().min(0).max(86_400),
});

export const invitationSectionsSchema = z.object({
  quote: z.boolean(),
  brideGroom: z.boolean(),
  events: z.boolean(),
  liveStreaming: z.boolean(),
  loveStory: z.boolean(),
  gallery: z.boolean(),
  gift: z.boolean(),
  rsvp: z.boolean(),
});

export const invitationCoverSchema = z.object({
  label_top: z.string().max(80),
  button_text: z.string().min(1, "Teks tombol sampul wajib diisi.").max(50),
  photo_url: mediaUrlSchema.nullable(),
});

export const invitationQuoteSchema = z.object({
  religion: religionCategorySchema,
  text: z.string().max(1000),
  ref: z.string().max(120),
  photo_url: mediaUrlSchema.nullable(),
  photo_shape: z.enum(["landscape", "portrait"]).optional(),
});

export const couplePersonSchema = z.object({
  nick: z.string().min(1, "Nama panggilan mempelai wajib diisi.").max(50),
  full: z.string().min(1, "Nama lengkap mempelai wajib diisi.").max(120),
  parents: z.string().max(200),
  ig: z.string().max(200),
  photo_url: mediaUrlSchema.nullable(),
});

export const invitationCoupleSchema = z.object({
  bride: couplePersonSchema,
  groom: couplePersonSchema,
});

export const TURUT_MENGUNDANG_MAX_PER_SIDE = 30;

const turutMengundangListSchema = z
  .array(z.string().max(160))
  .max(TURUT_MENGUNDANG_MAX_PER_SIDE)
  .default([]);

export const turutMengundangSchema = z.object({
  enabled: z.boolean(),
  bride_side: turutMengundangListSchema,
  groom_side: turutMengundangListSchema,
  text: z.string().max(1000),
});

export const invitationEventItemSchema = z.object({
  id: eventSlotIdSchema,
  enabled: z.boolean(),
  title: z.string().min(1).max(80),
  date: isoDateSchema,
  time: z.string().max(60),
  venue: z.string().max(140),
  address: z.string().max(280),
  maps_url: optionalHttpsUrlSchema,
});

export const liveStreamingConfigSchema = z.object({
  enabled: z.boolean(),
  url: optionalHttpsUrlSchema,
});

export const loveStoryChapterSchema = z.object({
  title: z.string().min(1).max(80),
  body: z.string().min(1).max(600),
});

export const invitationLoveStorySchema = z.object({
  photo_url: mediaUrlSchema.nullable(),
  photo_aspect: loveStoryAspectSchema,
  chapters: z.array(loveStoryChapterSchema).max(12, "Maksimal 12 bab perjalanan cinta."),
});

export const invitationGallerySchema = z.object({
  photos: z
    .array(mediaUrlSchema)
    .max(
      MEDIA_LIMITS.MAX_GALLERY_PHOTOS,
      `Galeri dibatasi maksimal ${MEDIA_LIMITS.MAX_GALLERY_PHOTOS} foto.`,
    ),
  youtube_url: z.string().max(500).nullable(),
  video_aspect: videoAspectSchema,
});

export const giftBankItemSchema = z.object({
  bank: z.string().min(1).max(40),
  holder: z.string().min(1).max(120),
  number: z.string().min(3).max(50),
});

export const physicalKadoConfigSchema = z.object({
  enabled: z.boolean(),
  name: z.string().max(120),
  address: z.string().max(300),
});

export const personalQrisConfigSchema = z.object({
  enabled: z.boolean(),
  image_url: mediaUrlSchema.nullable(),
});

export const invitationGiftsSchema = z.object({
  banks: z.array(giftBankItemSchema).max(6, "Maksimal 6 rekening amplop digital."),
  physical_kado: physicalKadoConfigSchema,
  personal_qris: personalQrisConfigSchema,
});

export const invitationClosingSchema = z.object({
  photo_url: mediaUrlSchema.nullable(),
  text: z.string().max(600),
});

export const waTemplateConfigSchema = z.object({
  preset: waPresetSchema,
  body: z.string().min(1).max(1500),
});

export const invitationContentSchema = z.object({
  theme_id: z.string().regex(SLUG_FORMAT_REGEX, "Format theme_id tidak valid."),
  timezone: timezoneSchema,
  motion_enabled: z.boolean(),
  couple_order: coupleOrderSchema,
  hero_date: isoDateSchema,
  meta: invitationMetaSchema,
  bgm: invitationBgmSchema,
  sections: invitationSectionsSchema,
  cover: invitationCoverSchema,
  quote: invitationQuoteSchema,
  couple: invitationCoupleSchema,
  turut_mengundang: turutMengundangSchema,
  events: z.array(invitationEventItemSchema).min(1).max(3),
  live_streaming: liveStreamingConfigSchema,
  love_story: invitationLoveStorySchema,
  gallery: invitationGallerySchema,
  gifts: invitationGiftsSchema,
  closing: invitationClosingSchema,
  wa_template: waTemplateConfigSchema,
});

// Compile-time bidirectional contract lock between Zod schema and TypeScript interface
type InferredContent = z.infer<typeof invitationContentSchema>;
type AssertAssignable<Target, Source extends Target> = Source;
export type _ContractForwardLock = AssertAssignable<InvitationContentJSON, InferredContent>;
export type _ContractReverseLock = AssertAssignable<InferredContent, InvitationContentJSON>;

// -----------------------------------------------------------------------------
// 4. Default Content Factory & Safe Draft Parser (Zero Unsafe Casts)
// -----------------------------------------------------------------------------

export function createDefaultInvitationContent(
  overrides?: Partial<Pick<InvitationContentJSON, "theme_id" | "hero_date">>,
): InvitationContentJSON {
  const defaultQuote = QUOTE_BANK.islam[0] ?? {
    ref: "( QS. Ar-Rum ayat 21 )",
    text: '"Dan Kami menciptakan kamu berpasang-pasangan."',
  };

  return {
    theme_id: overrides?.theme_id ?? DEFAULT_THEME_ID,
    timezone: "WIB",
    motion_enabled: true,
    couple_order: "bride_first",
    hero_date: overrides?.hero_date ?? "2026-12-28",
    meta: {
      og_title: "Undangan Pernikahan Wulan & Brian",
      og_description:
        "Dengan memohon rahmat Tuhan, kami mengundang Bapak/Ibu/Saudara/i menghadiri hari bahagia kami.",
    },
    bgm: {
      enabled: true,
      source: "youtube",
      preset: null,
      custom_mp3_url: null,
      youtube_url: null,
      youtube_id: null,
      start_seconds: 0,
    },
    sections: {
      quote: true,
      brideGroom: true,
      events: true,
      liveStreaming: true,
      loveStory: true,
      gallery: true,
      gift: true,
      rsvp: true,
    },
    cover: {
      label_top: "THE WEDDING OF",
      button_text: "Buka Undangan",
      photo_url: null,
    },
    quote: {
      religion: "islam",
      text: defaultQuote.text,
      ref: defaultQuote.ref,
      photo_url: null,
    },
    couple: {
      bride: {
        nick: "Wulan",
        full: "Shafana Wulan Devina",
        parents: "Putri Pertama dari Bapak Hendra & Ibu Sari",
        ig: "@shafanawulan",
        photo_url: null,
      },
      groom: {
        nick: "Brian",
        full: "Brian Azka Nugroho",
        parents: "Putra Pertama dari Bapak Budi & Ibu Rina",
        ig: "@brianazka",
        photo_url: null,
      },
    },
    turut_mengundang: {
      enabled: false,
      bride_side: ["Keluarga Besar Bapak Hendra", "Bapak & Ibu RT 05 / RW 02"],
      groom_side: ["Keluarga Besar Bapak Budi", "Rekan Kerja PT Nusantara Jaya"],
      text: "",
    },
    events: [
      {
        id: "akad",
        enabled: true,
        title: "Akad Nikah",
        date: "2026-12-21",
        time: "09:00 - Selesai",
        venue: "Kediaman Mempelai Wanita",
        address: "Jl. Boulevard Raya No. 18, Bekasi",
        maps_url: "https://maps.google.com/?q=Bekasi",
      },
      {
        id: "resepsi",
        enabled: true,
        title: "Resepsi",
        date: "2026-12-21",
        time: "11:00 - Selesai",
        venue: "Gedung Serbaguna Grand Kamala",
        address: "Jl. Boulevard Raya No. 18, Bekasi",
        maps_url: "https://maps.google.com/?q=Bekasi",
      },
      {
        id: "ngunduh",
        enabled: false,
        title: "Ngunduh Mantu",
        date: "2026-12-28",
        time: "09:00 - Selesai",
        venue: "Kediaman Mempelai Pria",
        address: "Jl. Kemang Selatan No. 12, Jakarta Selatan",
        maps_url: "https://maps.google.com/?q=Kemang+Jakarta",
      },
    ],
    live_streaming: {
      enabled: false,
      url: "",
    },
    love_story: {
      photo_url: null,
      photo_aspect: "landscape",
      chapters: [
        {
          title: "AWAL BERTEMU",
          body: "Berawal dari bangku perkuliahan pada tahun 2019, kami mulai saling mengenal.",
        },
        {
          title: "LAMARAN",
          body: "Bersama kedua keluarga besar, kami mengikat niat baik menuju pernikahan.",
        },
      ],
    },
    gallery: {
      photos: [],
      youtube_url: null,
      video_aspect: "16:9",
    },
    gifts: {
      banks: [
        {
          bank: "BCA",
          holder: "Shafana Wulan Devina",
          number: "1234567890",
        },
      ],
      physical_kado: {
        enabled: true,
        name: "Shafana Wulan Devina",
        address: "Jl. Boulevard Raya No. 18, Bekasi",
      },
      personal_qris: {
        enabled: false,
        image_url: null,
      },
    },
    closing: {
      photo_url: null,
      text: "Merupakan suatu kebahagiaan dan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
    },
    wa_template: {
      preset: "islami",
      body: WA_PRESETS.islami,
    },
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .slice(0, TURUT_MENGUNDANG_MAX_PER_SIDE);
}

/** Bagian Amplop Digital hanya ditampilkan bila ada sesuatu untuk ditampilkan. */
export function hasGiftContent(c: InvitationContentJSON): boolean {
  return (
    c.gifts.banks.length > 0 ||
    (c.gifts.personal_qris.enabled && Boolean(c.gifts.personal_qris.image_url)) ||
    (c.gifts.physical_kado.enabled && Boolean(c.gifts.physical_kado.address.trim()))
  );
}

/**
 * Isi awal draf BARU milik customer: tanpa data contoh (alamat, rekening, kisah cinta)
 * supaya tidak ada undangan yang tersebar dengan data orang lain. Kolom kosong diisi
 * customer di builder; contoh tetap tampil sebagai placeholder di kolom.
 */
export function createStarterInvitationContent(params?: {
  theme_id?: string;
  bride_nick?: string;
  groom_nick?: string;
  /** Tanggal acara YYYY-MM-DD. Tanpa ini dipakai tanggal contoh yang belum lewat. */
  hero_date?: string;
  country?: CountryCode;
}): InvitationContentJSON {
  const c = createDefaultInvitationContent({
    theme_id: params?.theme_id,
    hero_date: params?.hero_date ?? sampleEventDate(new Date()),
  });
  const bride = params?.bride_nick?.trim() || "Wulan";
  const groom = params?.groom_nick?.trim() || "Brian";
  c.meta.og_title = `Undangan Pernikahan ${bride} & ${groom}`;
  c.couple.bride = { nick: bride, full: bride, parents: "", ig: "", photo_url: null };
  c.couple.groom = { nick: groom, full: groom, parents: "", ig: "", photo_url: null };
  c.turut_mengundang = { enabled: false, bride_side: [], groom_side: [], text: "" };
  c.events = c.events.map((ev) => ({
    ...ev,
    date: c.hero_date,
    time: "",
    venue: "",
    address: "",
    maps_url: "",
  }));
  c.love_story = { ...c.love_story, chapters: [] };
  c.gifts = {
    banks: [],
    physical_kado: { enabled: false, name: "", address: "" },
    personal_qris: { enabled: false, image_url: null },
  };
  if (params?.country && params.country !== "id") {
    return applyCountryProfile(c, params.country);
  }
  return c;
}

export function parseInvitationContent(raw: unknown): InvitationContentJSON {
  const direct = invitationContentSchema.safeParse(raw);
  if (direct.success) {
    return direct.data;
  }

  const base = createDefaultInvitationContent();
  if (!isPlainRecord(raw)) {
    return base;
  }

  const candidate = {
    ...base,
    ...raw,
    meta: isPlainRecord(raw.meta) ? { ...base.meta, ...raw.meta } : base.meta,
    bgm: isPlainRecord(raw.bgm) ? { ...base.bgm, ...raw.bgm } : base.bgm,
    sections: isPlainRecord(raw.sections) ? { ...base.sections, ...raw.sections } : base.sections,
    cover: isPlainRecord(raw.cover) ? { ...base.cover, ...raw.cover } : base.cover,
    quote: isPlainRecord(raw.quote) ? { ...base.quote, ...raw.quote } : base.quote,
    couple: isPlainRecord(raw.couple)
      ? {
          bride: isPlainRecord(raw.couple.bride)
            ? { ...base.couple.bride, ...raw.couple.bride }
            : base.couple.bride,
          groom: isPlainRecord(raw.couple.groom)
            ? { ...base.couple.groom, ...raw.couple.groom }
            : base.couple.groom,
        }
      : base.couple,
    turut_mengundang: isPlainRecord(raw.turut_mengundang)
      ? {
          ...base.turut_mengundang,
          ...raw.turut_mengundang,
          // Undangan lama belum punya daftar: jangan ikut terisi contoh bawaan.
          bride_side: toStringList(raw.turut_mengundang.bride_side),
          groom_side: toStringList(raw.turut_mengundang.groom_side),
          text:
            typeof raw.turut_mengundang.text === "string" ? raw.turut_mengundang.text : "",
        }
      : base.turut_mengundang,
    live_streaming: isPlainRecord(raw.live_streaming)
      ? { ...base.live_streaming, ...raw.live_streaming }
      : base.live_streaming,
    love_story: isPlainRecord(raw.love_story)
      ? { ...base.love_story, ...raw.love_story }
      : base.love_story,
    gallery: isPlainRecord(raw.gallery) ? { ...base.gallery, ...raw.gallery } : base.gallery,
    gifts: isPlainRecord(raw.gifts)
      ? {
          ...base.gifts,
          ...raw.gifts,
          physical_kado: isPlainRecord(raw.gifts.physical_kado)
            ? { ...base.gifts.physical_kado, ...raw.gifts.physical_kado }
            : base.gifts.physical_kado,
          personal_qris: isPlainRecord(raw.gifts.personal_qris)
            ? { ...base.gifts.personal_qris, ...raw.gifts.personal_qris }
            : base.gifts.personal_qris,
        }
      : base.gifts,
    closing: isPlainRecord(raw.closing) ? { ...base.closing, ...raw.closing } : base.closing,
    wa_template: isPlainRecord(raw.wa_template)
      ? { ...base.wa_template, ...raw.wa_template }
      : base.wa_template,
  };

  const merged = invitationContentSchema.safeParse(candidate);
  return merged.success ? merged.data : base;
}

// -----------------------------------------------------------------------------
// 5. Server-Side Anti-Cheat Lock Validator (Mirrors PostgreSQL Trigger)
// -----------------------------------------------------------------------------

export type InvitationLockCheckResult =
  | { ok: true }
  | { ok: false; code: "SLUG_LOCKED" | "COUPLE_NAME_LOCKED"; message: string };

export function validateInvitationUpdateLocks(params: {
  publishedAt: string | Date | null;
  currentSlug: string;
  nextSlug: string;
  currentContent: InvitationContentJSON;
  nextContent: InvitationContentJSON;
  now?: Date;
}): InvitationLockCheckResult {
  if (!params.publishedAt) {
    return { ok: true };
  }

  const normalizedCurrentSlug = params.currentSlug.trim().toLowerCase();
  const normalizedNextSlug = params.nextSlug.trim().toLowerCase();

  if (normalizedCurrentSlug !== normalizedNextSlug) {
    return {
      ok: false,
      code: "SLUG_LOCKED",
      message: "Slug URL terkunci permanen setelah undangan dipublikasikan.",
    };
  }

  const publishedDate =
    params.publishedAt instanceof Date ? params.publishedAt : new Date(params.publishedAt);
  const now = params.now ?? new Date();
  const graceMs = LIFECYCLE_LIMITS.COUPLE_NAME_EDIT_GRACE_DAYS * 24 * 60 * 60 * 1000;

  if (!Number.isNaN(publishedDate.getTime()) && now.getTime() > publishedDate.getTime() + graceMs) {
    const brideChanged =
      params.currentContent.couple.bride.full.trim() !==
      params.nextContent.couple.bride.full.trim();
    const groomChanged =
      params.currentContent.couple.groom.full.trim() !==
      params.nextContent.couple.groom.full.trim();

    if (brideChanged || groomChanged) {
      return {
        ok: false,
        code: "COUPLE_NAME_LOCKED",
        message:
          "Batas koreksi nama lengkap mempelai (7 hari sejak publikasi) telah berakhir. Gunakan tombol + Buat Undangan Baru untuk pasangan berbeda.",
      };
    }
  }

  return { ok: true };
}

// -----------------------------------------------------------------------------
// 6. API Route Handler Input Schemas (Presign, Guests, RSVP, Checkout)
// -----------------------------------------------------------------------------

export const rsvpSubmitSchema = z.object({
  guest_name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(1, "Nama tamu wajib diisi.").max(100, "Nama tamu maksimal 100 karakter.")),
  attendance: rsvpAttendanceSchema,
  pax: z.coerce.number().int().min(1).max(10).default(1),
  message: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(1, "Ucapan wajib diisi.").max(600, "Ucapan maksimal 600 karakter.")),
  dietary: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().max(160))
    .optional(),
  voice: z
    .object({
      mime: z.enum(["audio/webm", "audio/mp4", "audio/ogg"]),
      data: z.string().min(100).max(620_000).regex(/^[A-Za-z0-9+/]+={0,2}$/, "Rekaman tidak valid."),
      seconds: z.coerce.number().int().min(1).max(30),
    })
    .optional(),
});

export const guestBulkInputSchema = z.object({
  raw_names: z.string().min(1, "Masukkan minimal satu nama tamu.").max(8000),
});

export function parseBulkGuestNames(rawNames: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of rawNames.split(/[,\n]+/)) {
    const cleaned = sanitizePlainText(part).slice(0, 120);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 200) break;
  }

  return result;
}

export const presignUploadRequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("invitation_image"),
    invitation_id: z.string().uuid(),
    slot: z.enum(["cover", "quote", "bride", "groom", "love_story", "gallery", "qris", "closing"]),
    content_type: z.enum(["image/webp", "image/jpeg", "image/png"]),
    byte_size: z
      .number()
      .int()
      .positive()
      .max(MEDIA_LIMITS.MAX_IMAGE_UPLOAD_BYTES, "Ukuran foto melebihi batas maksimal 2 MB."),
    pending_gallery_count: z.number().int().min(0).max(MEDIA_LIMITS.MAX_GALLERY_PHOTOS).default(0),
  }),
  z.object({
    kind: z.literal("invitation_mp3"),
    invitation_id: z.string().uuid(),
    content_type: z.enum(["audio/mpeg", "audio/mp3"]),
    byte_size: z
      .number()
      .int()
      .positive()
      .max(MEDIA_LIMITS.MAX_MP3_UPLOAD_BYTES, "Ukuran audio MP3 melebihi batas maksimal 5 MB."),
  }),
  z.object({
    kind: z.literal("reseller_logo"),
    content_type: z.enum(["image/webp", "image/png", "image/jpeg"]),
    byte_size: z
      .number()
      .int()
      .positive()
      .max(MEDIA_LIMITS.MAX_IMAGE_UPLOAD_BYTES, "Ukuran logo melebihi batas maksimal 2 MB."),
  }),
]);

export const checkoutQuoteRequestSchema = z.object({
  item_type: z.enum(["lite", "pro", "gold", "renew_1y", "quota_10", "quota_25"]),
  invitation_id: z.string().uuid().optional(),
  payment_method: z.enum(["qris", "va"]).default("qris"),
  add_qr_checkin: z.boolean().default(false),
  voucher_code: z
    .string()
    .trim()
    .toUpperCase()
    .max(32)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});
