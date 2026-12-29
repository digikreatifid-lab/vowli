import type {
  BgmPresetId,
  InvitationSections,
  ReligionCategory,
  TimezoneCode,
  WaPresetId,
} from "@/types/invitation";

// -----------------------------------------------------------------------------
// 1. Server-Authoritative Rupiah Pricing (Integer IDR — Never Trust Client)
// -----------------------------------------------------------------------------
export const PRICING = {
  LITE_IDR: 49_000,
  PRO_IDR: 99_000,
  GOLD_IDR: 125_000,
  ORDER_BUMP_QR_IDR: 49_000,
  RENEW_LITE_IDR: 29_000,
  RENEW_PRO_IDR: 39_000,
  WO_QUOTA_10_IDR: 350_000,
  WO_QUOTA_25_IDR: 650_000,
  VA_ADMIN_FEE_IDR: 4_440,
  QRIS_MDR_RATE: 0.007,
  MIN_GROSS_AMOUNT_IDR: 1_000,
} as const;

// -----------------------------------------------------------------------------
// 2. Media & Lifecycle Hard Limits
// -----------------------------------------------------------------------------
export const MEDIA_LIMITS = {
  MAX_GALLERY_PHOTOS: 15,
  TARGET_WEBP_BYTES: 300 * 1024,
  MAX_IMAGE_UPLOAD_BYTES: 2 * 1024 * 1024,
  MAX_MP3_UPLOAD_BYTES: 5 * 1024 * 1024,
  MAX_IMAGE_DIMENSION_PX: 1600,
} as const;

export const LIFECYCLE_LIMITS = {
  ACTIVE_DURATION_DAYS: 365,
  PREVIEW_TTL_HOURS: 48,
  COUPLE_NAME_EDIT_GRACE_DAYS: 7,
  R2_PURGE_GRACE_DAYS: 45,
} as const;

export const DEFAULT_THEME_ID = "moon-navy";

export const RESERVED_SLUGS = new Set<string>([
  "mulai",
  "syarat-ketentuan",
  "kebijakan-privasi",
  "kebijakan-pengembalian",
  "lupa-password",
  "atur-password",
  "tema",
  "untuk-wo",
  "harga",
  "w",
  "blog",
  "katalog",
  "feed",
  "en",
  "my",
  "uk",
  "us",
  "sg",
  "ae",
  "admin",
  "api",
  "auth",
  "builder",
  "checkout",
  "cron",
  "dashboard",
  "login",
  "logout",
  "onboarding",
  "pricing",
  "preview",
  "register",
  "reseller",
  "scan",
  "settings",
  "static",
  "themes",
  "webhooks",
  "_next",
  "favicon-ico",
  "robots-txt",
  "sitemap-xml",
]);

// -----------------------------------------------------------------------------
// 3. Indonesian Timezones & BGM Presets
// -----------------------------------------------------------------------------
export const TIMEZONE_OFFSETS: Record<TimezoneCode, { label: string; utcOffset: string }> = {
  WIB: { label: "WIB (UTC+7)", utcOffset: "+07:00" },
  WITA: { label: "WITA (UTC+8)", utcOffset: "+08:00" },
  WIT: { label: "WIT (UTC+9)", utcOffset: "+09:00" },
  MYT: { label: "MYT Malaysia (UTC+8)", utcOffset: "+08:00" },
  SGT: { label: "SGT Singapura (UTC+8)", utcOffset: "+08:00" },
  GMT: { label: "GMT Inggris musim dingin (UTC+0)", utcOffset: "+00:00" },
  BST: { label: "BST Inggris musim panas (UTC+1)", utcOffset: "+01:00" },
  GST: { label: "GST UEA (UTC+4)", utcOffset: "+04:00" },
  EST: { label: "EST AS Timur, musim dingin (UTC-5)", utcOffset: "-05:00" },
  CST: { label: "CST AS Tengah, musim dingin (UTC-6)", utcOffset: "-06:00" },
  MST: { label: "MST AS Pegunungan, musim dingin (UTC-7)", utcOffset: "-07:00" },
  PST: { label: "PST AS Barat, musim dingin (UTC-8)", utcOffset: "-08:00" },
  EDT: { label: "EDT AS Timur, musim panas (UTC-4)", utcOffset: "-04:00" },
  CDT: { label: "CDT AS Tengah, musim panas (UTC-5)", utcOffset: "-05:00" },
  MDT: { label: "MDT AS Pegunungan, musim panas (UTC-6)", utcOffset: "-06:00" },
  PDT: { label: "PDT AS Barat, musim panas (UTC-7)", utcOffset: "-07:00" },
};

export const BGM_PRESETS: ReadonlyArray<{ id: BgmPresetId; label: string; path: string }> = [
  { id: "preset-piano-canon", label: "Romantis Piano — Canon in D", path: "/audio/bgm/preset-piano-canon.mp3" },
  { id: "preset-acoustic-white", label: "Akustik Hangat — Beautiful in White", path: "/audio/bgm/preset-acoustic-white.mp3" },
  { id: "preset-jawa-modern", label: "Gamelan Jawa Modern — Ladrang", path: "/audio/bgm/preset-jawa-modern.mp3" },
  { id: "preset-nasheed-soft", label: "Nasheed Instrumental — Barakallah", path: "/audio/bgm/preset-nasheed-soft.mp3" },
];

export const SECTION_LABELS: Record<keyof InvitationSections, string> = {
  quote: "Ayat / Kutipan",
  brideGroom: "Mempelai",
  events: "Rangkaian Acara",
  liveStreaming: "Live Streaming",
  loveStory: "Love Story",
  gallery: "Galeri & Film",
  gift: "Wedding Gift",
  rsvp: "Buku Tamu & RSVP",
};

// -----------------------------------------------------------------------------
// 4. 6-Category Indonesian Quote & Scripture Bank (QUOTE_BANK)
// -----------------------------------------------------------------------------
export interface QuoteBankEntry {
  ref: string;
  text: string;
}

export const RELIGION_LABELS: Record<ReligionCategory, string> = {
  islam: "Islam",
  kristen: "Kristen",
  katolik: "Katolik",
  hindu: "Hindu",
  buddha: "Buddha",
  umum: "Umum / Puitis",
};

export const QUOTE_BANK: Record<ReligionCategory, ReadonlyArray<QuoteBankEntry>> = {
  islam: [
    {
      ref: "( QS. Ar-Rum ayat 21 )",
      text: '"Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang."',
    },
    {
      ref: "( QS. Adz-Dzariyat ayat 49 )",
      text: '"Dan segala sesuatu Kami ciptakan berpasang-pasangan agar kamu mengingat (kebesaran Allah)."',
    },
    {
      ref: "( QS. An-Naba ayat 8 )",
      text: '"Dan Kami menciptakan kamu berpasang-pasangan."',
    },
  ],
  kristen: [
    {
      ref: "( Matius 19:6 )",
      text: '"Demikianlah mereka bukan lagi dua, melainkan satu. Karena itu, apa yang telah dipersatukan Allah, tidak boleh diceraikan manusia."',
    },
    {
      ref: "( 1 Korintus 13:4-7 )",
      text: '"Kasih itu sabar; kasih itu murah hati; ia tidak cemburu. Ia menutupi segala sesuatu, percaya segala sesuatu, mengharapkan segala sesuatu, sabar menanggung segala sesuatu."',
    },
    {
      ref: "( Pengkhotbah 4:9 )",
      text: '"Berdua lebih baik dari pada seorang diri, karena mereka menerima upah yang baik dalam jerih payah mereka."',
    },
  ],
  katolik: [
    {
      ref: "( Markus 10:9 )",
      text: '"Karena itu, apa yang telah dipersatukan Allah, tidak boleh diceraikan manusia."',
    },
    {
      ref: "( Kolose 3:14 )",
      text: '"Dan di atas semuanya itu: kenakanlah kasih, sebagai pengikat yang mempersatukan dan menyempurnakan."',
    },
  ],
  hindu: [
    {
      ref: "( Rgveda X.85.42 )",
      text: '"Ya Tuhanku Yang Maha Pengasih, anugerahkanlah kepada pasangan pengantin ini kebahagiaan, keduanya tiada terpisahkan, panjang umur, dan berbahagia bersama keluarga."',
    },
    {
      ref: "( Atharvaveda XIV.1.42 )",
      text: '"Semoga cinta kasih dan keharmonisan senantiasa menyertai langkah kalian berdua dalam mengarungi bahtera rumah tangga."',
    },
  ],
  buddha: [
    {
      ref: "( Dhammapada 204 )",
      text: '"Kesehatan adalah keuntungan terbesar, kepuasan adalah kekayaan terbesar, kepercayaan adalah saudara terbaik, dan cinta kasih membawa kedamaian sejati."',
    },
    {
      ref: "( Sigalovada Sutta )",
      text: '"Suami dan istri hendaknya saling menghormati, setia, saling mendukung, serta menjaga keharmonisan rumah tangga dengan penuh kasih."',
    },
  ],
  umum: [
    {
      ref: "( Kutipan Pernikahan )",
      text: '"Cinta bukan sekadar saling memandang, melainkan melihat bersama ke arah yang sama untuk selamanya."',
    },
    {
      ref: "( Kutipan Pernikahan )",
      text: '"Dua hati, satu langkah, dan satu janji untuk saling menjaga dalam setiap musim kehidupan."',
    },
  ],
};

// -----------------------------------------------------------------------------
// 5. 4 WhatsApp Broadcast Presets ({{nama_tamu}}, {{pasangan}}, {{tanggal}}, {{link}})
// -----------------------------------------------------------------------------
export const WA_PRESET_LABELS: Record<WaPresetId, string> = {
  islami: "Islami",
  formal: "Formal Umum",
  santai: "Santai / Teman",
  kristiani: "Kristiani",
};

export const WA_PRESETS: Record<WaPresetId, string> = {
  islami:
    "Assalamu'alaikum Warahmatullahi Wabarakatuh\n\nKepada Yth. Bapak/Ibu/Saudara/i *{{nama_tamu}}*,\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami *{{pasangan}}* pada {{tanggal}}.\n\nInfo lengkap & konfirmasi kehadiran dapat dibuka melalui tautan berikut:\n{{link}}\n\nWassalamu'alaikum Warahmatullahi Wabarakatuh",
  formal:
    "Kepada Yth. Bapak/Ibu/Saudara/i *{{nama_tamu}}*,\n\nDengan segala kerendahan hati, kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada acara pernikahan kami *{{pasangan}}* pada {{tanggal}}.\n\nDetail acara & lokasi:\n{{link}}\n\nAtas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami ucapkan terima kasih.",
  santai:
    "Halo *{{nama_tamu}}*!\n\nKabar bahagia nih, kami (*{{pasangan}}*) mau menikah pada {{tanggal}}. Bakal senang banget kalau kamu bisa hadir!\n\nCek detail acara & RSVP di sini ya:\n{{link}}",
  kristiani:
    "Shalom *{{nama_tamu}}*,\n\nDengan penuh ucapan syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri Pemberkatan & Resepsi Pernikahan *{{pasangan}}* pada {{tanggal}}.\n\nTautan undangan digital:\n{{link}}\n\nTuhan memberkati.",
};
