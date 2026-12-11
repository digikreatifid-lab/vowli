import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { handlePaymentWebhookPayload } from "@/lib/payments/webhookProcessor";
import { buildRsvpCsvContent } from "@/lib/rsvp/csv";
import { slugSchema } from "@/lib/validators";

describe("audit keamanan tahap 3", () => {
  it("slug undangan tidak boleh memakai nama halaman baru", () => {
    for (const s of ["mulai", "lupa-password", "atur-password", "admin"]) {
      expect(slugSchema.safeParse(s).success).toBe(false);
    }
    expect(slugSchema.safeParse("dina-raka").success).toBe(true);
  });

  it("CSV RSVP menetralkan formula, termasuk awalan tab", () => {
    const csv = buildRsvpCsvContent([
      { guest_name: "=HYPERLINK(\"x\")", attendance: "Hadir", pax: 1, message: "\t=1+1", is_hidden: false },
    ]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`"'\t=1+1"`);
  });

  it("webhook bertanda tangan palsu tidak menyimpan payload utuh", async () => {
    const logs: unknown[] = [];
    const res = await handlePaymentWebhookPayload(
      {
        order_id: "VWL-1",
        status_code: "200",
        gross_amount: "1000.00",
        transaction_status: "settlement",
        signature_key: "x".repeat(128),
        junk: "y".repeat(50_000),
      },
      {
        serverKey: "server-key-uji",
        processPaidRpc: async () => ({ outcome: "processed" }),
        markUnpaidStatus: async () => {},
        writeWebhookLog: async (entry) => {
          logs.push(entry.rawPayload);
        },
      },
    );
    expect(res.httpStatus).toBe(401);
    expect(JSON.stringify(logs[0]).length).toBeLessThan(400);
  });

  it("migration 36 mengunci RPC RSVP dan hak app_settings", () => {
    const sql = fs.readFileSync(
      path.resolve(__dirname, "../supabase/migrations/20261205000036_security_hardening_3.sql"),
      "utf8",
    );
    expect(sql).toMatch(/revoke all on function public\.submit_rsvp[\s\S]*from public, anon, authenticated/);
    expect(sql).toContain("revoke all on public.app_settings from anon, authenticated");
    expect(sql).toContain("DRAFT_LIMIT_REACHED");
  });
});
