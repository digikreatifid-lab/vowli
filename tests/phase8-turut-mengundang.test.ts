import { describe, expect, it } from "vitest";
import { getTurutMengundangView } from "@/lib/turutMengundang";
import { createDefaultInvitationContent, parseInvitationContent } from "@/lib/validators";

describe("Turut Mengundang — daftar per pihak mempelai", () => {
  it("undangan lama (hanya teks) tetap tampil tanpa ikut terisi nama contoh", () => {
    const base = createDefaultInvitationContent();
    const legacy = {
      ...base,
      turut_mengundang: { enabled: true, text: "Keluarga Besar Bani Salim" },
    };
    const parsed = parseInvitationContent(legacy);
    expect(parsed.turut_mengundang.bride_side).toEqual([]);
    expect(parsed.turut_mengundang.groom_side).toEqual([]);
    const view = getTurutMengundangView(parsed);
    expect(view?.groups).toEqual([]);
    expect(view?.note).toBe("Keluarga Besar Bani Salim");
  });

  it("mengurutkan pihak sesuai urutan mempelai dan membuang baris kosong", () => {
    const base = createDefaultInvitationContent();
    const content = {
      ...base,
      couple_order: "groom_first" as const,
      turut_mengundang: {
        enabled: true,
        bride_side: ["Keluarga Bapak Hendra", "  "],
        groom_side: ["Keluarga Bapak Budi"],
        text: "",
      },
    };
    const view = getTurutMengundangView(content);
    expect(view?.groups.map((g) => g.names)).toEqual([["Keluarga Bapak Budi"], ["Keluarga Bapak Hendra"]]);
    expect(view?.groups[0]?.label).toContain(base.couple.groom.nick);
  });

  it("tidak tampil bila nonaktif atau kosong", () => {
    const base = createDefaultInvitationContent();
    expect(getTurutMengundangView(base)).toBeNull();
    const empty = { ...base, turut_mengundang: { enabled: true, bride_side: [""], groom_side: [], text: " " } };
    expect(getTurutMengundangView(empty)).toBeNull();
  });
});
