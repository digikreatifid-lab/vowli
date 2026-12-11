import { swapWaTemplateForCountry } from "@/lib/waPresets";
import { swapQuoteForCountry } from "@/lib/quoteBank";
import type { InvitationContentJSON, TimezoneCode } from "@/types/invitation";

export type CountryCode = "id" | "my" | "uk" | "ae" | "us" | "sg";

export interface CountryProfile {
  code: CountryCode;
  label: string;
  lang: "id" | "ms" | "en" | "ar";
  timezone: TimezoneCode;
  coverButton: string;
  coverLabel: string;
  ogTitle: (bride: string, groom: string) => string;
  ogDescription: string;
  closing: string;
  /** Judul acara per id acara (akad, resepsi, ngunduh). */
  eventTitles: { akad: string; resepsi: string; ngunduh: string };
  /** Seksi: nilai yang DITIMPA saat profil diterapkan (yang tidak disebut tidak disentuh). */
  sections: Partial<Record<"gift" | "liveStreaming", boolean>>;
  /** Acara ketiga aktif secara bawaan? */
  thirdEventEnabled: boolean;
  /** Placeholder bidang orang tua di builder. */
  parentsPlaceholder: { bride: string; groom: string };
  /** Teks bagian hadiah. */
  giftHint: string;
  /** Nama bank contoh saat menambah rekening. */
  defaultBank: string;
}

export const COUNTRY_PROFILES: Record<CountryCode, CountryProfile> = {
  id: {
    code: "id",
    label: "Indonesia",
    lang: "id",
    timezone: "WIB",
    coverButton: "Buka Undangan",
    coverLabel: "THE WEDDING OF",
    ogTitle: (b, g) => `Undangan Pernikahan ${b} & ${g}`,
    ogDescription:
      "Dengan memohon rahmat Tuhan, kami mengundang Bapak/Ibu/Saudara/i menghadiri hari bahagia kami.",
    closing:
      "Merupakan suatu kebahagiaan dan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
    eventTitles: { akad: "Akad Nikah", resepsi: "Resepsi", ngunduh: "Ngunduh Mantu" },
    sections: { gift: true },
    thirdEventEnabled: false,
    parentsPlaceholder: {
      bride: "Putri Pertama dari Bapak ... & Ibu ...",
      groom: "Putra Pertama dari Bapak ... & Ibu ...",
    },
    giftHint: "Rekening bank, QRIS pribadi, atau alamat kado fisik.",
    defaultBank: "MANDIRI",
  },
  my: {
    code: "my",
    label: "Malaysia",
    lang: "ms",
    timezone: "MYT",
    coverButton: "Buka Jemputan",
    coverLabel: "WALIMATULURUS",
    ogTitle: (b, g) => `Jemputan Perkahwinan ${b} & ${g}`,
    ogDescription:
      "Dengan penuh kesyukuran, kami menjemput tuan/puan ke majlis perkahwinan kami.",
    closing:
      "Kehadiran dan doa restu tuan/puan amatlah kami hargai. Terima kasih atas keikhlasan anda.",
    eventTitles: { akad: "Akad Nikah", resepsi: "Majlis Resepsi", ngunduh: "Majlis Menyambut Menantu" },
    sections: { gift: true },
    thirdEventEnabled: false,
    parentsPlaceholder: {
      bride: "Anak sulung kepada Encik ... & Puan ...",
      groom: "Anak sulung kepada Encik ... & Puan ...",
    },
    giftHint: "Nombor akaun bank, DuitNow, atau alamat hadiah.",
    defaultBank: "MAYBANK",
  },
  uk: {
    code: "uk",
    label: "United Kingdom",
    lang: "en",
    timezone: "GMT",
    coverButton: "Open Invitation",
    coverLabel: "THE WEDDING OF",
    ogTitle: (b, g) => `Wedding Invitation ${b} & ${g}`,
    ogDescription: "Together with our families, we invite you to celebrate our wedding day.",
    closing:
      "Your presence at our wedding would mean the world to us. We look forward to celebrating with you.",
    eventTitles: { akad: "Ceremony", resepsi: "Reception", ngunduh: "Evening Party" },
    sections: { gift: false },
    thirdEventEnabled: false,
    parentsPlaceholder: {
      bride: "Daughter of Mr ... & Mrs ...",
      groom: "Son of Mr ... & Mrs ...",
    },
    giftHint: "Gift list link, bank details, or a note about gifts.",
    defaultBank: "BARCLAYS",
  },
  us: {
    code: "us",
    label: "United States",
    lang: "en",
    timezone: "EST",
    coverButton: "Open Invitation",
    coverLabel: "THE WEDDING OF",
    ogTitle: (b, g) => `Wedding Invitation ${b} & ${g}`,
    ogDescription: "Together with our families, we invite you to celebrate our wedding day.",
    closing:
      "Your presence at our wedding would mean the world to us. We can't wait to celebrate with you.",
    eventTitles: { akad: "Wedding Ceremony", resepsi: "Reception", ngunduh: "After Party" },
    sections: { gift: false },
    thirdEventEnabled: false,
    parentsPlaceholder: {
      bride: "Daughter of Mr. ... & Mrs. ...",
      groom: "Son of Mr. ... & Mrs. ...",
    },
    giftHint: "Registry link, bank details, or a note about gifts.",
    defaultBank: "CHASE",
  },
  sg: {
    code: "sg",
    label: "Singapore",
    lang: "en",
    timezone: "SGT",
    coverButton: "Open Invitation",
    coverLabel: "THE WEDDING OF",
    ogTitle: (b, g) => `Wedding Invitation of ${b} & ${g}`,
    ogDescription: "Together with our families, we invite you to celebrate our wedding day.",
    closing:
      "Your presence at our wedding would mean the world to us. We look forward to celebrating with you.",
    eventTitles: { akad: "Solemnisation", resepsi: "Wedding Banquet", ngunduh: "Tea Ceremony" },
    sections: { gift: true },
    thirdEventEnabled: false,
    parentsPlaceholder: {
      bride: "Daughter of Mr ... & Mrs ...",
      groom: "Son of Mr ... & Mrs ...",
    },
    giftHint: "PayNow number or UEN, bank details, or a note about angpao and gifts.",
    defaultBank: "DBS",
  },
  ae: {
    code: "ae",
    label: "الإمارات (UAE)",
    lang: "ar",
    timezone: "GST",
    coverButton: "افتح الدعوة",
    coverLabel: "حفل زفاف",
    ogTitle: (b, g) => `دعوة زفاف ${b} و${g}`,
    ogDescription: "يسعدنا دعوتكم لمشاركتنا فرحة زفافنا.",
    closing: "يشرفنا حضوركم ومشاركتنا هذه الفرحة، ونشكركم على دعواتكم الطيبة.",
    eventTitles: { akad: "عقد القران", resepsi: "حفل الزفاف", ngunduh: "الزفة" },
    sections: { gift: false },
    thirdEventEnabled: false,
    parentsPlaceholder: {
      bride: "ابنة السيد ... والسيدة ...",
      groom: "ابن السيد ... والسيدة ...",
    },
    giftHint: "رابط قائمة الهدايا أو بيانات الحساب.",
    defaultBank: "EMIRATES NBD",
  },
};

export const COUNTRY_LIST: CountryProfile[] = [
  COUNTRY_PROFILES.id,
  COUNTRY_PROFILES.my,
  COUNTRY_PROFILES.uk,
  COUNTRY_PROFILES.us,
  COUNTRY_PROFILES.sg,
  COUNTRY_PROFILES.ae,
];

export function parseCountry(v: unknown): CountryCode {
  return v === "my" || v === "uk" || v === "us" || v === "ae" || v === "sg" ? v : "id";
}

/** Semua nilai bawaan dari semua profil (dan bawaan lama), untuk mengenali teks yang belum diubah pelanggan. */
function knownDefaults(pick: (p: CountryProfile) => string): Set<string> {
  return new Set(COUNTRY_LIST.map(pick));
}

const LEGACY_EVENT_TITLES = new Set(["Akad Nikah", "Resepsi", "Ngunduh Mantu", "Resepsi Pernikahan"]);

function swap(current: string, defaults: Set<string>, next: string): string {
  const c = current.trim();
  return c === "" || defaults.has(c) ? next : current;
}

/**
 * Terapkan profil negara: teks bawaan diganti HANYA bila masih sama dengan bawaan
 * (yang sudah diketik sendiri oleh pelanggan tidak ditimpa). Bahasa & zona waktu selalu mengikuti.
 */
export function applyCountryProfile(
  content: InvitationContentJSON,
  country: CountryCode,
): InvitationContentJSON {
  const p = COUNTRY_PROFILES[country];
  const bride = content.couple.bride.nick || "Wulan";
  const groom = content.couple.groom.nick || "Brian";

  const ogTitleDefaults = new Set(
    COUNTRY_LIST.map((x) => x.ogTitle(bride, groom)).concat(
      COUNTRY_LIST.map((x) => x.ogTitle("Wulan", "Brian")),
    ),
  );
  const eventDefaults = new Set<string>([
    ...LEGACY_EVENT_TITLES,
    ...COUNTRY_LIST.flatMap((x) => [x.eventTitles.akad, x.eventTitles.resepsi, x.eventTitles.ngunduh]),
  ]);

  const giftReady =
    content.gifts.banks.length > 0 ||
    (content.gifts.personal_qris.enabled && Boolean(content.gifts.personal_qris.image_url)) ||
    (content.gifts.physical_kado.enabled && Boolean(content.gifts.physical_kado.address.trim()));

  const next: InvitationContentJSON = {
    ...content,
    timezone: p.timezone,
    // Seksi hadiah mengikuti kebiasaan negara, kecuali pelanggan sudah mengisi data hadiah.
    sections: {
      ...content.sections,
      gift: giftReady ? content.sections.gift : (p.sections.gift ?? content.sections.gift),
    },
    meta: {
      ...content.meta,
      country,
      lang: p.lang,
      og_title: swap(content.meta.og_title, ogTitleDefaults, p.ogTitle(bride, groom)),
      og_description: swap(content.meta.og_description, knownDefaults((x) => x.ogDescription), p.ogDescription),
    },
    cover: {
      ...content.cover,
      label_top: swap(content.cover.label_top, knownDefaults((x) => x.coverLabel).add("THE WEDDING OF"), p.coverLabel),
      button_text: swap(content.cover.button_text, knownDefaults((x) => x.coverButton), p.coverButton),
    },
    quote: swapQuoteForCountry(content.quote, country),
    wa_template: swapWaTemplateForCountry(content.wa_template, country),
    closing: {
      ...content.closing,
      text: swap(content.closing.text, knownDefaults((x) => x.closing), p.closing),
    },
    events: content.events.map((ev) => {
      const key = ev.id === "akad" || ev.id === "resepsi" || ev.id === "ngunduh" ? ev.id : null;
      if (!key) return ev;
      return { ...ev, title: swap(ev.title, eventDefaults, p.eventTitles[key]) };
    }),
  };
  return next;
}
