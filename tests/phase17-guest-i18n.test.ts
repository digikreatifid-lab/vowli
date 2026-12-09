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
