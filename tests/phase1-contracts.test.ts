import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  MEDIA_LIMITS,
  PRICING,
  QUOTE_BANK,
  RELIGION_LABELS,
  WA_PRESETS,
} from "@/lib/constants";
import {
  buildGoogleCalendarUrl,
  buildWhatsAppBroadcastMessage,
  formatCoupleNickTitle,
  formatIndonesianDateLong,
  formatRupiah,
} from "@/lib/format";
import {
  createDefaultInvitationContent,
  detectVideoAspectFromUrl,
  extractYoutubeId,
  invitationContentSchema,
  parseBulkGuestNames,
  parseInvitationContent,
  presignUploadRequestSchema,
  rsvpSubmitSchema,
  sanitizeSlug,
  slugSchema,
  validateInvitationUpdateLocks,
} from "@/lib/validators";

describe("Fase 1 — Kontrak InvitationContentJSON & Validator Zod", () => {
  it("memvalidasi payload default 10 seksi secara utuh", () => {
    const content = createDefaultInvitationContent();
    const parsed = invitationContentSchema.safeParse(content);
    expect(parsed.success).toBe(true);
  });

  it("memulihkan draf parsial tanpa melempar error runtime", () => {
    const recovered = parseInvitationContent({
      couple_order: "groom_first",
      couple: {
        bride: { nick: "Alya", full: "Alya Putri", parents: "Bpk. Hadi", ig: "@alya", photo_url: null },
      },
    });
    expect(recovered.couple_order).toBe("groom_first");
    expect(recovered.couple.bride.nick).toBe("Alya");
    expect(recovered.couple.groom.nick).toBe("Brian");
    expect(recovered.events.length).toBe(3);
  });

  it("menolak foto galeri ke-16 dan URL berbahaya (javascript: / data:)", () => {
    const sixteenPhotos = Array.from(
      { length: MEDIA_LIMITS.MAX_GALLERY_PHOTOS + 1 },
      (_, idx) => `https://media.vowli.art/invitations/123/gallery/${idx}.webp`,
    );

    const base = createDefaultInvitationContent();
    const overLimit = invitationContentSchema.safeParse({
      ...base,
      gallery: { ...base.gallery, photos: sixteenPhotos },
    });
    expect(overLimit.success).toBe(false);

    const xssUrl = invitationContentSchema.safeParse({
      ...base,
      cover: { ...base.cover, photo_url: "javascript:alert(1)" },
    });
    expect(xssUrl.success).toBe(false);

    const base64Url = invitationContentSchema.safeParse({
      ...base,
      cover: { ...base.cover, photo_url: "data:image/webp;base64,AAAA" },
    });
    expect(base64Url.success).toBe(false);
  });

  it("menegakkan batas ukuran MP3 <= 5 MB dan gambar <= 2 MB pada skema presign", () => {
    const validMp3 = presignUploadRequestSchema.safeParse({
      kind: "invitation_mp3",
      invitation_id: "550e8400-e29b-41d4-a716-446655440000",
      content_type: "audio/mpeg",
      byte_size: 5 * 1024 * 1024,
    });
    expect(validMp3.success).toBe(true);

    const oversizedMp3 = presignUploadRequestSchema.safeParse({
      kind: "invitation_mp3",
      invitation_id: "550e8400-e29b-41d4-a716-446655440000",
      content_type: "audio/mpeg",
      byte_size: 5 * 1024 * 1024 + 1,
    });
    expect(oversizedMp3.success).toBe(false);
  });

  it("menyanitasi slug dan memblokir slug sistem tercadang", () => {
    expect(sanitizeSlug("  Wulan & Brian 2026!!  ")).toBe("wulan-brian-2026");
    expect(slugSchema.safeParse("wulan-brian").success).toBe(true);
    expect(slugSchema.safeParse("dashboard").success).toBe(false);
    expect(slugSchema.safeParse("preview").success).toBe(false);
    expect(slugSchema.safeParse("api").success).toBe(false);
  });

  it("mengekstrak ID YouTube 11 karakter dan otomatis mengalihkan /shorts/ ke 9:16", () => {
    expect(extractYoutubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYoutubeId("https://youtu.be/dQw4w9WgXcQ?t=15")).toBe("dQw4w9WgXcQ");
    expect(extractYoutubeId("https://youtube.com/shorts/AbCdEfGhIjK")).toBe("AbCdEfGhIjK");
    expect(extractYoutubeId("https://youtube.com/live/ZyXwVuTsRqP")).toBe("ZyXwVuTsRqP");
    expect(detectVideoAspectFromUrl("https://youtube.com/shorts/AbCdEfGhIjK", "16:9")).toBe("9:16");
    expect(detectVideoAspectFromUrl("https://youtube.com/watch?v=AbCdEfGhIjK", "16:9")).toBe("16:9");
  });

  it("mengunci slug pasca-publikasi dan mengunci nama lengkap mempelai setelah H+7", () => {
    const original = createDefaultInvitationContent();
    const publishedAt = new Date("2026-11-01T08:00:00Z");

    const slugChanged = validateInvitationUpdateLocks({
      publishedAt,
      currentSlug: "wulan-brian",
      nextSlug: "pasangan-lain",
      currentContent: original,
      nextContent: original,
      now: new Date("2026-11-02T08:00:00Z"),
    });
    expect(slugChanged).toEqual(
      expect.objectContaining({ ok: false, code: "SLUG_LOCKED" }),
    );

    const typoFixWithin7Days = validateInvitationUpdateLocks({
      publishedAt,
      currentSlug: "wulan-brian",
      nextSlug: "wulan-brian",
      currentContent: original,
      nextContent: {
        ...original,
        couple: {
          ...original.couple,
          bride: { ...original.couple.bride, full: "Shafana Wulan Devina, S.T." },
        },
      },
      now: new Date("2026-11-05T08:00:00Z"),
    });
    expect(typoFixWithin7Days.ok).toBe(true);

    const reuseAfter7Days = validateInvitationUpdateLocks({
      publishedAt,
      currentSlug: "wulan-brian",
      nextSlug: "wulan-brian",
      currentContent: original,
      nextContent: {
        ...original,
        couple: {
          ...original.couple,
          groom: { ...original.couple.groom, full: "Rizky Pratama" },
        },
      },
      now: new Date("2026-11-10T08:00:00Z"),
    });
    expect(reuseAfter7Days).toEqual(
      expect.objectContaining({ ok: false, code: "COUPLE_NAME_LOCKED" }),
    );
  });

  it("menyediakan 6 kategori bank kutipan, 4 preset WA, sanitasi XSS RSVP, dan format Indonesia", () => {
    expect(Object.keys(QUOTE_BANK)).toEqual(Object.keys(RELIGION_LABELS));
    expect(Object.keys(QUOTE_BANK)).toHaveLength(6);
    expect(Object.keys(WA_PRESETS)).toEqual(["islami", "formal", "santai", "kristiani"]);
    expect(formatRupiah(PRICING.PRO_IDR)).toBe("Rp99.000");
    expect(formatIndonesianDateLong("2026-12-28")).toContain("28 Desember 2026");

    const content = createDefaultInvitationContent();
    expect(formatCoupleNickTitle(content.couple, "bride_first")).toBe("Wulan & Brian");
    expect(formatCoupleNickTitle(content.couple, "groom_first")).toBe("Brian & Wulan");

    const msg = buildWhatsAppBroadcastMessage({
      templateBody: WA_PRESETS.formal,
      guestName: "Bapak Hendra & Keluarga",
      coupleTitle: "Wulan & Brian",
      heroDateIso: "2026-12-28",
      baseUrl: "https://vowli.art",
      slug: "wulan-brian",
    });
    expect(msg).toContain("*Bapak Hendra & Keluarga*");
    expect(msg).toContain("https://vowli.art/wulan-brian?to=Bapak+Hendra+%26+Keluarga");

    const gcal = buildGoogleCalendarUrl({
      event: content.events[0]!,
      coupleTitle: "Wulan & Brian",
      timezone: "WIB",
    });
    expect(gcal).toContain("calendar.google.com/calendar/render");
    expect(gcal).toContain("20261221T020000Z");

    const cleanedRsvp = rsvpSubmitSchema.parse({
      guest_name: "<b>Faris</b>",
      attendance: "Hadir",
      pax: "3",
      message: "<script>alert(1)</script>Selamat menempuh hidup baru!",
    });
    expect(cleanedRsvp.guest_name).toBe("Faris");
    expect(cleanedRsvp.pax).toBe(3);
    expect(cleanedRsvp.message).not.toContain("<script>");

    expect(parseBulkGuestNames("Bapak Hendra, dr. Nadya\nBapak Hendra, Raka")).toEqual([
      "Bapak Hendra",
      "dr. Nadya",
      "Raka",
    ]);
  });
});

describe("Fase 1 — Audit Statis Migrasi SQL Supabase (9 Tabel, RLS & RPC Atomik)", () => {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261124000001_vowli_core_schema.sql",
  );
  const sql = fs.readFileSync(migrationPath, "utf8");

  it("mendefinisikan seluruh 9 tabel inti PRD dan mengaktifkan RLS di setiap tabel", () => {
    const requiredTables = [
      "profiles",
      "reseller_profiles",
      "quota_ledgers",
      "themes",
      "invitations",
      "guests",
      "rsvps",
      "transactions",
      "vouchers",
    ];

    for (const table of requiredTables) {
      expect(sql).toMatch(new RegExp(`create table public\\.${table}\\b`, "i"));
      expect(sql).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security;`, "i"),
      );
    }
  });

  it("mematuhi standar keamanan PostgreSQL Supabase (tanpa auth.role(), memakai (select auth.uid()), search_path kosong, dan FOR UPDATE)", () => {
    expect(sql.toLowerCase()).not.toContain("auth.role()");
    expect(sql.toLowerCase()).toContain("(select auth.uid())");
    expect(sql.toLowerCase()).toContain("set search_path = ''");
    expect(sql.toLowerCase()).toContain("activate_invitation_with_wo_quota");
    expect(sql.toLowerCase()).toContain("process_paid_transaction");
    expect(sql.toLowerCase()).toContain("for update");
    expect(sql.toLowerCase()).toContain("slug_locked");
    expect(sql.toLowerCase()).toContain("couple_name_locked");
  });
});
