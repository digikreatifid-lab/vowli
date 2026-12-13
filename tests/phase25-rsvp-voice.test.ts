import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VOICE_MAX_BYTES, looksLikeAudio, voiceEnabled, voiceExtension } from "@/lib/rsvp/voice";
import { rsvpSubmitSchema, createStarterInvitationContent } from "@/lib/validators";

const base = { guest_name: "Budi", attendance: "Hadir", pax: 1, message: "Selamat!" };
const b64 = "A".repeat(200);

describe("voice note tamu", () => {
  it("skema menerima voice 30 detik dan menolak yang lebih lama atau format lain", () => {
    expect(rsvpSubmitSchema.safeParse({ ...base, voice: { mime: "audio/webm", data: b64, seconds: 30 } }).success).toBe(true);
    expect(rsvpSubmitSchema.safeParse({ ...base, voice: { mime: "audio/webm", data: b64, seconds: 31 } }).success).toBe(false);
    expect(rsvpSubmitSchema.safeParse({ ...base, voice: { mime: "audio/wav", data: b64, seconds: 5 } }).success).toBe(false);
    expect(rsvpSubmitSchema.safeParse({ ...base, voice: { mime: "audio/webm", data: "<script>" + b64, seconds: 5 } }).success).toBe(false);
    expect(rsvpSubmitSchema.safeParse(base).success).toBe(true);
  });

  it("memeriksa tanda awal file audio", () => {
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
    const mp4 = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(looksLikeAudio("audio/webm", webm)).toBe(true);
    expect(looksLikeAudio("audio/mp4", mp4)).toBe(true);
    expect(looksLikeAudio("audio/webm", png)).toBe(false);
    expect(looksLikeAudio("audio/mp4", webm)).toBe(false);
    expect(voiceExtension("audio/mp4")).toBe("m4a");
    expect(VOICE_MAX_BYTES).toBeLessThan(600_000);
  });

  it("aktif secara bawaan dan bisa dimatikan pemilik", () => {
    const c = createStarterInvitationContent({ theme_id: "autumn-mist", bride_nick: "A", groom_nick: "B" });
    expect(voiceEnabled(c)).toBe(true);
    expect(voiceEnabled({ ...c, meta: { ...c.meta, rsvp_voice: false } })).toBe(false);
  });

  it("migrasi 45: tabel terpisah, tanpa akses publik", () => {
    const sql = fs.readFileSync(path.join(process.cwd(), "supabase/migrations/20261213000045_rsvp_voice_notes.sql"), "utf8");
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("revoke all on public.rsvp_voices from anon, authenticated");
    expect(sql).not.toMatch(/grant select on public\.rsvp_voices to[^;]*anon/);
  });

  it("API membatasi laju, mengecek jenis file, dan hanya menulis lewat server", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/app/api/rsvp/[slug]/route.ts"), "utf8");
    expect(src).toContain("rsvp-voice:");
    expect(src).toContain("looksLikeAudio");
    expect(src).toContain("VOICE_MAX_BYTES");
    expect(src).toContain("createSupabaseAdminClient");
  });
});
