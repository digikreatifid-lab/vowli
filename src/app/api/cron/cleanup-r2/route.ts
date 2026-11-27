import { NextResponse } from "next/server";
import { executeCleanupR2Job } from "@/lib/cron/cleanupR2";
import { purgeR2InvitationPrefix } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

async function handleCronRequest(request: Request) {
  const authHeader = request.headers.get("authorization");
  const expectedSecret = process.env.CRON_SECRET;

  if (!isSupabaseConfigured()) {
    // Verifikasi otorisasi tetap ditegakkan meskipun database belum dihubungkan
    const result = await executeCleanupR2Job(authHeader, {
      expectedCronSecret: expectedSecret,
      expireDueInvitations: async () => 0,
      listDueForPurge: async () => [],
      purgePrefixInR2: async () => 0,
      markMediaPurged: async () => {},
    });
    return NextResponse.json(result.body, { status: result.httpStatus });
  }

  const admin = createSupabaseAdminClient();

  const result = await executeCleanupR2Job(authHeader, {
    expectedCronSecret: expectedSecret,
    async expireDueInvitations() {
      const { data, error } = await admin.rpc("expire_due_invitations");
      if (error) throw new Error(error.message);
      return typeof data === "number" ? data : 0;
    },
    async expireStaleRecords() {
      await admin.rpc("expire_stale_records");
    },
    async listDueForPurge(batchSize) {
      const { data, error } = await admin.rpc("list_invitations_due_for_purge", {
        p_batch_size: batchSize,
      });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    async purgePrefixInR2(invitationId) {
      return purgeR2InvitationPrefix(invitationId);
    },
    async markMediaPurged(invitationId) {
      const { error } = await admin.rpc("mark_media_purged", {
        p_invitation_id: invitationId,
      });
      if (error) throw new Error(error.message);
    },
  });

  return NextResponse.json(result.body, { status: result.httpStatus });
}

export async function GET(request: Request) {
  return handleCronRequest(request);
}

export async function POST(request: Request) {
  return handleCronRequest(request);
}
