import { describe, expect, it } from "vitest";
import { createGuestI18n, parseGuestLang } from "@/lib/i18n/guest";
import { TIMEZONE_OFFSETS } from "@/lib/constants";

describe("bahasa undangan tamu", () => {
  it("parseGuestLang jatuh ke Indonesia untuk nilai asing", () => {
    expect(parseGuestLang("en")).toBe("en");
    expect(parseGuestLang("ms")).toBe("ms");
    expect(parseGuestLang("ar")).toBe("ar");
    expect(parseGuestLang("fr")).toBe("id");
    expect(parseGuestLang(undefined)).toBe("id");
  });

  it("menerjemahkan label tetap dan membiarkan teks tak dikenal", () => {
    const en = createGuestI18n("en");
    expect(en.t("Buka Undangan")).toBe("Open Invitation");
    expect(en.t("teks bebas pengantin")).toBe("teks bebas pengantin");
    expect(en.t("Nomor rekening {bank} disalin", { bank: "BCA" })).toBe("BCA account number copied");
    expect(createGuestI18n("id").t("Buka Undangan")).toBe("Buka Undangan");
  });

  it("Arab memakai tata letak kanan-ke-kiri", () => {
    expect(createGuestI18n("ar").dir).toBe("rtl");
    expect(createGuestI18n("ms").dir).toBe("ltr");
  });

  it("menerjemahkan keterangan orang tua bawaan", () => {
    expect(createGuestI18n("en").tUser("Putri Pertama dari Bapak Hendra & Ibu Sari")).toBe(
      "First daughter of Mr. Hendra & Mrs. Sari",
    );
  });

  it("zona waktu luar negeri punya offset", () => {
    expect(TIMEZONE_OFFSETS.MYT.utcOffset).toBe("+08:00");
    expect(TIMEZONE_OFFSETS.GST.utcOffset).toBe("+04:00");
  });
});

import { tierHasRsvp } from "@/lib/tiers";

describe("Buku Tamu RSVP per paket", () => {
  it("hanya Pro dan Gold yang punya RSVP", () => {
    expect(tierHasRsvp("lite")).toBe(false);
    expect(tierHasRsvp("pro")).toBe(true);
    expect(tierHasRsvp("gold")).toBe(true);
  });
});

import { parseInvitationContent, createDefaultInvitationContent } from "@/lib/validators";

describe("bentuk foto kutipan", () => {
  it("menyimpan portrait dan tetap valid tanpa nilai", () => {
    const c = createDefaultInvitationContent();
    expect(parseInvitationContent({ ...c, quote: { ...c.quote, photo_shape: "portrait" } }).quote.photo_shape).toBe("portrait");
    expect(parseInvitationContent(c).quote.photo_shape).toBeUndefined();
  });
});

import { applyCountryProfile, COUNTRY_PROFILES } from "@/lib/countryProfiles";
import { createStarterInvitationContent } from "@/lib/validators";

describe("profil negara", () => {
  it("draf baru Malaysia memakai bahasa, zona waktu, dan nama acara setempat", () => {
    const c = createStarterInvitationContent({ country: "my", bride_nick: "Aina", groom_nick: "Hafiz" });
    expect(c.meta.lang).toBe("ms");
    expect(c.timezone).toBe("MYT");
    expect(c.events.find((e) => e.id === "resepsi")?.title).toBe("Majlis Resepsi");
    expect(c.meta.og_title).toBe("Jemputan Perkahwinan Aina & Hafiz");
  });
  it("tidak menimpa teks yang sudah diketik pelanggan", () => {
    const base = createStarterInvitationContent({});
    base.closing.text = "Teks saya sendiri";
    base.events[0]!.title = "Akad di Masjid";
    const uk = applyCountryProfile(base, "uk");
    expect(uk.closing.text).toBe("Teks saya sendiri");
    expect(uk.events[0]!.title).toBe("Akad di Masjid");
    expect(uk.events[1]!.title).toBe(COUNTRY_PROFILES.uk.eventTitles.resepsi);
    expect(uk.timezone).toBe("GMT");
  });
  it("bisa kembali ke Indonesia", () => {
    const back = applyCountryProfile(applyCountryProfile(createStarterInvitationContent({}), "ae"), "id");
    expect(back.events[0]!.title).toBe("Akad Nikah");
    expect(back.meta.lang).toBe("id");
  });
});

describe("profil negara: seksi", () => {
  it("UK menyembunyikan hadiah bila kosong, tetap tampil bila sudah diisi", () => {
    const empty = applyCountryProfile(createStarterInvitationContent({}), "uk");
    expect(empty.sections.gift).toBe(false);
    const filled = createStarterInvitationContent({});
    filled.gifts.banks = [{ bank: "BARCLAYS", holder: "A", number: "1" }];
    expect(applyCountryProfile(filled, "uk").sections.gift).toBe(true);
  });
});

import { localizeDemoContent } from "@/lib/demoLocalized";
describe("demo per negara", () => {
  it("mengganti nama, tempat, dan ayat contoh", () => {
    const base = createStarterInvitationContent({});
    const uk = localizeDemoContent(base, "uk");
    expect(uk.couple.bride.nick).toBe("Emily");
    expect(uk.events[0]!.venue).toBe("The Willow Orangery");
    expect(uk.meta.lang).toBe("en");
    expect(localizeDemoContent(base, "id")).toBe(base);
  });
});

describe("profil Amerika", () => {
  it("draf US: bahasa Inggris, zona waktu EST, tanggal format AS", () => {
    const c = createStarterInvitationContent({ country: "us" });
    expect(c.meta.lang).toBe("en");
    expect(c.timezone).toBe("EST");
    expect(c.events[0]!.title).toBe("Wedding Ceremony");
    expect(createGuestI18n("en", "us").fmtDate("2027-02-14")).toBe("Sunday, February 14, 2027");
    expect(createGuestI18n("en", "uk").fmtDate("2027-02-14")).toContain("14 February 2027");
  });
});
