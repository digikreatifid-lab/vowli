import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { shouldOfferDraftRecovery, type LocalDraftBackup } from "@/lib/studio/localStore";
import { createStarterInvitationContent } from "@/lib/validators";

const server = {
  slug: "sari-budi",
  content_json: createStarterInvitationContent({ theme_id: "autumn-mist", bride_nick: "Sari", groom_nick: "Budi" }),
  updated_at: "2026-12-13T02:00:00.000Z",
};

function backup(over: Partial<LocalDraftBackup> = {}): LocalDraftBackup {
  return {
    slug: server.slug,
    theme_id: server.content_json.theme_id,
    content_json: structuredClone(server.content_json),
    saved_at: "2026-12-13T02:10:00.000Z",
    ...over,
  };
}

describe("banner cadangan lokal di builder", () => {
  it("tidak muncul bila isi cadangan sama dengan server walau jamnya lebih baru", () => {
    expect(shouldOfferDraftRecovery(backup(), server)).toBe(false);
  });

  it("tidak muncul bila cadangan lebih lama dari server", () => {
    const b = backup({ saved_at: "2026-12-13T01:00:00.000Z" });
    b.content_json.couple.bride.nick = "Beda";
    expect(shouldOfferDraftRecovery(b, server)).toBe(false);
  });

  it("muncul bila cadangan lebih baru DAN isinya berbeda", () => {
    const b = backup();
    b.content_json.couple.bride.nick = "Sarah";
    expect(shouldOfferDraftRecovery(b, server)).toBe(true);
  });

  it("muncul bila tema atau slug di cadangan berbeda", () => {
    expect(shouldOfferDraftRecovery(backup({ slug: "lain" }), server)).toBe(true);
    const b = backup({ theme_id: "blue-moon" });
    b.content_json = { ...b.content_json, theme_id: "blue-moon" };
    expect(shouldOfferDraftRecovery(b, server)).toBe(true);
  });

  it("urutan kunci JSON tidak dianggap perubahan", () => {
    const b = backup();
    const { couple, ...rest } = b.content_json;
    b.content_json = { ...rest, couple } as typeof b.content_json;
    expect(shouldOfferDraftRecovery(b, server)).toBe(false);
  });

  it("autosave menghapus cadangan setelah simpan berhasil dan menyimpan saat builder ditutup", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/lib/studio/useAutosave.ts"), "utf8");
    expect(src).toContain("clearDraftBackup(invitationId)");
    expect(src).toContain("flushSaveRef.current(false)");
    expect(src).toContain("body.length < 60_000");
  });
});
