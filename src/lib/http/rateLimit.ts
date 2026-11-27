import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

/**
 * Rate limit fixed-window. Memakai RPC hit_rate_limit (service role) agar aman untuk
 * beberapa proses Node sekaligus; jatuh ke penghitung memori bila database tidak tersedia.
 */
const memoryBuckets = new Map<string, { hits: number; resetAtMs: number }>();
const MEMORY_BUCKET_CAP = 5000;

export function hitMemoryRateLimit(bucketKey: string, maxHits: number, windowSeconds: number): boolean {
  const now = Date.now();
  if (memoryBuckets.size > MEMORY_BUCKET_CAP) {
    for (const [key, bucket] of memoryBuckets) {
      if (bucket.resetAtMs <= now) memoryBuckets.delete(key);
    }
  }
  const existing = memoryBuckets.get(bucketKey);
  if (!existing || existing.resetAtMs <= now) {
    memoryBuckets.set(bucketKey, { hits: 1, resetAtMs: now + windowSeconds * 1000 });
    return true;
  }
  existing.hits += 1;
  return existing.hits <= maxHits;
}

export function resetMemoryRateLimits(): void {
  memoryBuckets.clear();
}

function hasServiceRoleKey(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(isSupabaseConfigured() && key && key !== "your-supabase-service-role-key");
}

/** true = boleh lanjut, false = batas terlampaui. */
export async function hitRateLimit(
  bucketKey: string,
  maxHits: number,
  windowSeconds: number,
): Promise<boolean> {
  if (!hasServiceRoleKey()) {
    return hitMemoryRateLimit(bucketKey, maxHits, windowSeconds);
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("hit_rate_limit", {
      p_bucket_key: bucketKey,
      p_max_hits: maxHits,
      p_window_seconds: windowSeconds,
    });
    if (error || typeof data !== "boolean") {
      return hitMemoryRateLimit(bucketKey, maxHits, windowSeconds);
    }
    return data;
  } catch {
    return hitMemoryRateLimit(bucketKey, maxHits, windowSeconds);
  }
}

/** Semua batas harus lolos. Berhenti di batas pertama yang gagal. */
export async function hitRateLimits(
  limits: Array<{ key: string; max: number; windowSeconds: number }>,
): Promise<{ ok: true } | { ok: false; retryAfterSeconds: number }> {
  for (const limit of limits) {
    const allowed = await hitRateLimit(limit.key, limit.max, limit.windowSeconds);
    if (!allowed) return { ok: false, retryAfterSeconds: limit.windowSeconds };
  }
  return { ok: true };
}
