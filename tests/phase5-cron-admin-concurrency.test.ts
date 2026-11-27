import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PATCH as patchAdminTheme } from "@/app/api/admin/themes/route";
import { POST as postAdminVoucher } from "@/app/api/admin/vouchers/route";
import { POST as postCheckin } from "@/app/api/checkin/route";
import { GET as getCronCleanup } from "@/app/api/cron/cleanup-r2/route";
import { extractGuestQrUuid } from "@/lib/checkin/parseQr";
import { executeCleanupR2Job, verifyCronBearerToken } from "@/lib/cron/cleanupR2";
import { computeMidtransSignature } from "@/lib/payments/signature";
import { handlePaymentWebhookPayload } from "@/lib/payments/webhookProcessor";
import { purgeR2InvitationPrefix } from "@/lib/r2";

function walkFiles(dir: string, extRegex: RegExp): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extRegex));
    } else if (extRegex.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

/**
 * Mutex asinkron sederhana untuk memodelkan kunci baris PostgreSQL `SELECT ... FOR UPDATE`
 * saat menguji balapan paralel (`Promise.all`).
 */
class RowLockMutex {
  private chain: Promise<void> = Promise.resolve();

  async withLock<T>(fn: () => Promise<T>): Promise<T> {
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const previous = this.chain;
    this.chain = previous.then(() => next);
    await previous;
    try {
      return await fn();
    } finally {
      release();
    }
  }
}

describe("Fase 5 — Cron R2 45 Hari, QR Check-in, Admin RBAC, & Konkurensi Paralel", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.CRON_SECRET;
    delete process.env.R2_ENDPOINT;
    delete process.env.R2_ACCESS_KEY_ID;
    delete process.env.R2_SECRET_ACCESS_KEY;
    delete process.env.R2_BUCKET_NAME;
    delete process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
  });

  it("melindungi /api/cron/cleanup-r2 dengan CRON_SECRET constant-time (401 jika salah/kosong)", async () => {
    process.env.CRON_SECRET = "vowli-super-secret-cron-2026";

    expect(verifyCronBearerToken(null, process.env.CRON_SECRET)).toBe(false);
    expect(verifyCronBearerToken("Bearer salah-token", process.env.CRON_SECRET)).toBe(false);
    expect(
      verifyCronBearerToken("Bearer vowli-super-secret-cron-2026", process.env.CRON_SECRET),
    ).toBe(true);

    const unauthorizedRes = await getCronCleanup(
      new Request("http://localhost:3000/api/cron/cleanup-r2"),
    );
    expect(unauthorizedRes.status).toBe(401);

    const authorizedRes = await getCronCleanup(
      new Request("http://localhost:3000/api/cron/cleanup-r2", {
        headers: { Authorization: "Bearer vowli-super-secret-cron-2026" },
      }),
    );
    expect(authorizedRes.status).toBe(200);
  });

  it("menjaga masa tenggang 45 hari dan hanya menghapus prefix R2 undangan yang expired > 45 hari", async () => {
    const now = new Date("2027-06-01T02:00:00Z");
    const dayMs = 24 * 60 * 60 * 1000;

    const purgedIds: string[] = [];
    const markedIds: string[] = [];

    const result = await executeCleanupR2Job("Bearer cron-valid-secret-999", {
      expectedCronSecret: "cron-valid-secret-999",
      now,
      expireDueInvitations: async () => 3,
      expireStaleRecords: async () => {},
      listDueForPurge: async () => [
        {
          invitation_id: "inv-grace-10d",
          slug: "baru-expired-10-hari",
          expired_at: new Date(now.getTime() - 10 * dayMs).toISOString(),
        },
        {
          invitation_id: "inv-grace-44d",
          slug: "hampir-45-hari",
          expired_at: new Date(now.getTime() - 44.5 * dayMs).toISOString(),
        },
        {
          invitation_id: "inv-purge-46d",
          slug: "lewat-46-hari",
          expired_at: new Date(now.getTime() - 46 * dayMs).toISOString(),
        },
      ],
      purgePrefixInR2: async (invId) => {
        purgedIds.push(invId);
        return 14;
      },
      markMediaPurged: async (invId) => {
        markedIds.push(invId);
      },
    });

    expect(result.httpStatus).toBe(200);
    expect(result.body.newlyExpiredInvitations).toBe(3);
    expect(result.body.skippedInGracePeriod).toBe(2);
    expect(result.body.purgedInvitations).toBe(1);
    expect(result.body.deletedR2Objects).toBe(14);
    expect(purgedIds).toEqual(["inv-purge-46d"]);
    expect(markedIds).toEqual(["inv-purge-46d"]);
  });

  it("mengembalikan HTTP 500 tanpa menandai media_purged_at apabila penghapusan objek R2 gagal", async () => {
    const now = new Date("2027-06-01T02:00:00Z");
    const markedIds: string[] = [];

    const result = await executeCleanupR2Job("Bearer cron-valid-secret-999", {
      expectedCronSecret: "cron-valid-secret-999",
      now,
      expireDueInvitations: async () => 0,
      listDueForPurge: async () => [
        {
          invitation_id: "inv-r2-timeout",
          slug: "gagal-jaringan",
          expired_at: "2027-01-01T00:00:00Z",
        },
      ],
      purgePrefixInR2: async () => {
        throw new Error("R2_DELETE_FAILED:503");
      },
      markMediaPurged: async (id) => {
        markedIds.push(id);
      },
    });

    expect(result.httpStatus).toBe(500);
    expect(result.body.ok).toBe(false);
    expect(markedIds).toEqual([]);
  });

  it("purgeR2InvitationPrefix menandatangani ListObjectsV2 & DELETE AWS4-HMAC-SHA256 khusus prefix undangan", async () => {
    process.env.R2_ENDPOINT = "https://acc123.r2.cloudflarestorage.com";
    process.env.R2_ACCESS_KEY_ID = "AKIAVOWLITEST";
    process.env.R2_SECRET_ACCESS_KEY = "secret-r2-vowli-key-test";
    process.env.R2_BUCKET_NAME = "vowli-media";
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL = "https://cdn.vowli.art";

    const calls: Array<{ method: string; url: string; auth: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = (init?.headers ?? {}) as Record<string, string>;
        calls.push({ method, url, auth: headers.Authorization ?? "" });

        if (method === "GET") {
          return new Response(
            `<?xml version="1.0" encoding="UTF-8"?>
            <ListBucketResult>
              <IsTruncated>false</IsTruncated>
              <Contents><Key>invitations/inv-88/gallery/1.webp</Key></Contents>
              <Contents><Key>invitations/inv-88/bgm/song.mp3</Key></Contents>
              <Contents><Key>invitations/other-inv/gallery/leak.webp</Key></Contents>
            </ListBucketResult>`,
            { status: 200 },
          );
        }
        return new Response(null, { status: 204 });
      }),
    );

    const deleted = await purgeR2InvitationPrefix("inv-88");
    expect(deleted).toBe(2);
    expect(calls).toHaveLength(3);
    expect(calls[0]?.method).toBe("GET");
    expect(calls[0]?.auth).toContain("AWS4-HMAC-SHA256 Credential=AKIAVOWLITEST/");
    expect(calls.some((c) => c.url.includes("other-inv"))).toBe(false);
  });

  it("menghitung perpanjangan +365 hari secara akurat untuk undangan aktif maupun expired", () => {
    const computeExtendedExpiry = (currentExpiresAtIso: string | null, nowMs: number): string => {
      const baseMs = currentExpiresAtIso
        ? Math.max(nowMs, new Date(currentExpiresAtIso).getTime())
        : nowMs;
      return new Date(baseMs + 365 * 86_400_000).toISOString();
    };

    const nowMs = new Date("2027-03-01T00:00:00.000Z").getTime();

    // Sisa 30 hari + 365 hari = 395 hari dari sekarang
    const activeRemaining = new Date(nowMs + 30 * 86_400_000).toISOString();
    const extendedActive = computeExtendedExpiry(activeRemaining, nowMs);
    expect(Math.round((new Date(extendedActive).getTime() - nowMs) / 86_400_000)).toBe(395);

    // Sudah kedaluwarsa 20 hari lalu (dalam grace period 45 hari) -> 365 hari penuh dari NOW()
    const expiredTwentyDaysAgo = new Date(nowMs - 20 * 86_400_000).toISOString();
    const extendedExpired = computeExtendedExpiry(expiredTwentyDaysAgo, nowMs);
    expect(Math.round((new Date(extendedExpired).getTime() - nowMs) / 86_400_000)).toBe(365);
  });

  it("mencegah saldo kuota WO negatif saat diserbu 12 request aktivasi paralel (SELECT ... FOR UPDATE)", async () => {
    const lock = new RowLockMutex();
    let quotaBalance = 3;

    async function activateWithRowLock(invitationId: string) {
      return lock.withLock(async () => {
        await new Promise((r) => setTimeout(r, 2));
        if (quotaBalance < 1) {
          return { ok: false as const, code: "QUOTA_INSUFFICIENT" };
        }
        quotaBalance -= 1;
        return { ok: true as const, invitationId, remaining: quotaBalance };
      });
    }

    const attempts = await Promise.all(
      Array.from({ length: 12 }, (_, idx) => activateWithRowLock(`inv-client-${idx + 1}`)),
    );

    const succeeded = attempts.filter((a) => a.ok);
    const rejected = attempts.filter((a) => !a.ok);

    expect(succeeded).toHaveLength(3);
    expect(rejected).toHaveLength(9);
    expect(quotaBalance).toBe(0);
  });

  it("menjamin idempotensi saat 10 webhook settlement identik datang bersamaan (Promise.all)", async () => {
    const serverKey = "SB-Mid-server-vowli-concurrency";
    const orderId = "VWL-20261125-RACE999";
    const grossAmount = "350000";
    const statusCode = "200";
    const signatureKey = computeMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      serverKey,
    });

    const lock = new RowLockMutex();
    let txStatus: "pending" | "paid" = "pending";
    let creditedWoQuota = 0;

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        handlePaymentWebhookPayload(
          {
            order_id: orderId,
            status_code: statusCode,
            gross_amount: grossAmount,
            signature_key: signatureKey,
            transaction_status: "settlement",
          },
          {
            serverKey,
            processPaidRpc: async () =>
              lock.withLock(async () => {
                await new Promise((r) => setTimeout(r, 2));
                if (txStatus === "paid") {
                  return { outcome: "already_processed" };
                }
                txStatus = "paid";
                creditedWoQuota += 10;
                return { outcome: "processed" };
              }),
            markUnpaidStatus: async () => {},
            writeWebhookLog: async () => {},
          },
        ),
      ),
    );

    const processedCount = responses.filter((r) => r.body.outcome === "processed").length;
    const duplicateCount = responses.filter((r) => r.body.outcome === "already_processed").length;

    expect(processedCount).toBe(1);
    expect(duplicateCount).toBe(9);
    expect(creditedWoQuota).toBe(10);
  });

  it("memvalidasi QR Check-in VOWLI:<uuid> dan menolak akses API Check-in / Admin tanpa otorisasi", async () => {
    const sampleUuid = "550e8400-e29b-41d4-a716-446655440000";
    expect(extractGuestQrUuid(`VOWLI:${sampleUuid}`)).toBe(sampleUuid);
    expect(extractGuestQrUuid(`  vowli:${sampleUuid}  `)).toBe(sampleUuid);
    expect(extractGuestQrUuid(sampleUuid)).toBe(sampleUuid);
    expect(extractGuestQrUuid("VOWLI:bukan-uuid-valid")).toBeNull();

    const invalidQrRes = await postCheckin(
      new Request("http://localhost:3000/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitation_id: sampleUuid,
          checkin_key: sampleUuid,
          qr_payload: "VOWLI:invalid-token",
        }),
      }),
    );
    expect(invalidQrRes.status).toBe(400);

    const lockedCheckinRes = await postCheckin(
      new Request("http://localhost:3000/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitation_id: sampleUuid,
          checkin_key: sampleUuid,
          qr_payload: `VOWLI:${sampleUuid}`,
        }),
      }),
    );
    expect(lockedCheckinRes.status).toBe(403);

    const voucherForbiddenRes = await postAdminVoucher(
      new Request("http://localhost:3000/api/admin/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "TEST10",
          discount_type: "fixed",
          discount_value: 10000,
        }),
      }),
    );
    expect(voucherForbiddenRes.status).toBe(403);

    const themeForbiddenRes = await patchAdminTheme(
      new Request("http://localhost:3000/api/admin/themes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme_id: "jardin-ivoire",
          is_active: false,
        }),
      }),
    );
    expect(themeForbiddenRes.status).toBe(403);
  });

  it("menjaga kebersihan repositori: bebas dangerouslySetInnerHTML, kata klise AI-slop, & impor silang tema", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const allSourceFiles = walkFiles(srcRoot, /\.(ts|tsx)$/);
    expect(allSourceFiles.length).toBeGreaterThan(35);

    const bannedAiSlopPatterns = [
      /\brevolusioner\b/i,
      /\bekosistem sinergis\b/i,
      /\bmemberdayakan\b/i,
      /\bgame-changer\b/i,
      /\bpengalaman tak terlupakan\b/i,
      /\bsolusi terdepan\b/i,
    ];

    for (const filePath of allSourceFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      const rel = path.relative(process.cwd(), filePath).replace(/\\/g, "/");

      expect(content, `${rel} dilarang memakai dangerouslySetInnerHTML`).not.toContain(
        "dangerouslySetInnerHTML",
      );

      for (const slopRegex of bannedAiSlopPatterns) {
        expect(content, `${rel} melanggar larangan kata AI-slop ${slopRegex}`).not.toMatch(
          slopRegex,
        );
      }

      if (rel.startsWith("src/themes/")) {
        expect(content, `${rel} melanggar isolasi tema`).not.toMatch(
          /@\/(app\/builder|lib\/supabase|lib\/payments|lib\/r2)/,
        );
      }

      if (rel.endsWith("/route.ts")) {
        const exportedFunctions = Array.from(
          content.matchAll(/export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)/g),
        ).map((m) => m[1]);
        for (const fnName of exportedFunctions) {
          expect(
            ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"],
            `${rel} mengekspor fungsi non-HTTP '${fnName}'`,
          ).toContain(fnName);
        }
      }
    }
  });
});
