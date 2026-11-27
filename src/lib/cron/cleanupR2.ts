import "server-only";
import crypto from "node:crypto";
import { LIFECYCLE_LIMITS } from "@/lib/constants";

export interface PurgeCandidateRow {
  invitation_id: string;
  slug: string;
  expired_at: string;
}

export interface CleanupR2Dependencies {
  expectedCronSecret: string | undefined;
  expireDueInvitations: () => Promise<number>;
  expireStaleRecords?: () => Promise<void>;
  listDueForPurge: (batchSize: number) => Promise<PurgeCandidateRow[]>;
  purgePrefixInR2: (invitationId: string) => Promise<number>;
  markMediaPurged: (invitationId: string) => Promise<void>;
  now?: Date;
}

export function verifyCronBearerToken(
  authorizationHeader: string | null,
  expectedSecret: string | undefined,
): boolean {
  if (!expectedSecret || expectedSecret.trim().length < 8 || !authorizationHeader) {
    return false;
  }

  const expectedHeader = `Bearer ${expectedSecret.trim()}`;
  const expectedBuf = Buffer.from(expectedHeader, "utf8");
  const receivedBuf = Buffer.from(authorizationHeader.trim(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Menjalankan siklus harian pembersihan media Cloudflare R2:
 * 1. Mengubah undangan lewat `expires_at` menjadi `expired`.
 * 2. Menjaga masa tenggang (grace period) 45 hari agar perpanjangan +1 tahun tetap utuh.
 * 3. Menghapus objek pada prefix `invitations/<id>/` untuk undangan yang telah expired > 45 hari
 *    dan menandai `media_purged_at`.
 */
export async function executeCleanupR2Job(
  authorizationHeader: string | null,
  deps: CleanupR2Dependencies,
): Promise<{ httpStatus: number; body: Record<string, unknown> }> {
  if (!verifyCronBearerToken(authorizationHeader, deps.expectedCronSecret)) {
    return {
      httpStatus: 401,
      body: {
        error: {
          code: "UNAUTHORIZED_CRON",
          message: "Header otorisasi CRON_SECRET tidak valid.",
        },
      },
    };
  }

  const now = deps.now ?? new Date();
  const graceCutoffMs =
    now.getTime() - LIFECYCLE_LIMITS.R2_PURGE_GRACE_DAYS * 24 * 60 * 60 * 1000;

  const newlyExpiredCount = await deps.expireDueInvitations();
  if (deps.expireStaleRecords) {
    await deps.expireStaleRecords();
  }

  const candidates = await deps.listDueForPurge(50);

  let purgedInvitations = 0;
  let deletedR2Objects = 0;
  let skippedInGracePeriod = 0;
  const failedInvitations: string[] = [];

  for (const item of candidates) {
    const expiredMs = new Date(item.expired_at).getTime();
    // Pengaman lapis kedua di aplikasi: pantang hapus jika belum melewati 45 hari penuh
    if (Number.isNaN(expiredMs) || expiredMs >= graceCutoffMs) {
      skippedInGracePeriod += 1;
      continue;
    }

    try {
      const removedCount = await deps.purgePrefixInR2(item.invitation_id);
      await deps.markMediaPurged(item.invitation_id);
      purgedInvitations += 1;
      deletedR2Objects += removedCount;
    } catch {
      failedInvitations.push(item.invitation_id);
    }
  }

  const httpStatus = failedInvitations.length > 0 ? 500 : 200;
  return {
    httpStatus,
    body: {
      ok: failedInvitations.length === 0,
      newlyExpiredInvitations: newlyExpiredCount,
      purgedInvitations,
      deletedR2Objects,
      skippedInGracePeriod,
      failedInvitations,
      executedAt: now.toISOString(),
    },
  };
}
