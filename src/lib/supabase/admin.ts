import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";

/**
 * Klien hak penuh (service_role) khusus Route Handler terverifikasi:
 * /api/webhooks/payment, /api/cron/cleanup-r2, rate limiter, dan panel /admin.
 * Dilarang keras dipakai untuk operasi mutasi langsung dari input user tanpa otorisasi.
 */
export function createSupabaseAdminClient() {
  const pub = getPublicEnv();
  const srv = getServerEnv();

  return createClient<Database>(pub.NEXT_PUBLIC_SUPABASE_URL, srv.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
