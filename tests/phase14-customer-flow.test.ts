import { describe, expect, it } from "vitest";
import {
  createStarterInvitationContent,
  hasGiftContent,
  invitationContentSchema,
} from "@/lib/validators";

describe("draf baru customer tanpa data contoh", () => {
  const c = createStarterInvitationContent({ theme_id: "ulos-toba", bride_nick: "Sari", groom_nick: "Budi" });

  it("lolos validasi skema", () => {
    expect(invitationContentSchema.safeParse(c).success).toBe(true);
  });

  it("tidak membawa alamat, rekening, atau kisah contoh", () => {
    expect(c.gifts.banks).toHaveLength(0);
    expect(c.gifts.physical_kado.enabled).toBe(false);
    expect(c.love_story.chapters).toHaveLength(0);
    for (const ev of c.events) {
      expect(ev.venue).toBe("");
      expect(ev.address).toBe("");
      expect(ev.maps_url).toBe("");
    }
    expect(c.couple.bride.nick).toBe("Sari");
    expect(c.couple.groom.parents).toBe("");
    expect(JSON.stringify(c)).not.toContain("1234567890");
    expect(JSON.stringify(c)).not.toContain("Bekasi");
  });

  it("amplop digital kosong disembunyikan", () => {
    expect(hasGiftContent(c)).toBe(false);
    const filled = { ...c, gifts: { ...c.gifts, banks: [{ bank: "BRI", holder: "Sari", number: "0123" }] } };
    expect(hasGiftContent(filled)).toBe(true);
  });
});

import fs from "node:fs";
import path from "node:path";

describe("migration 37 leads", () => {
  const sql = fs.readFileSync(
    path.resolve(__dirname, "../supabase/migrations/20261205000037_leads_crm.sql"),
    "utf8",
  );
  it("hanya service_role yang punya akses", () => {
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("revoke all on public.leads from anon, authenticated");
    expect(sql).toContain("unique index if not exists leads_phone_key");
  });
});
