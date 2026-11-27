import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export type AdminAuthResult =
  | { ok: true; userId: string; adminClient: ReturnType<typeof createSupabaseAdminClient> }
  | { ok: false; reason: "not_configured" | "unauthenticated" | "forbidden" };

/**
 * Memastikan pemanggil memiliki profiles.role === 'admin' di server.
 */
export async function verifyAdminSession(): Promise<AdminAuthResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, reason: "not_configured" };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, reason: "unauthenticated" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") {
    return { ok: false, reason: "forbidden" };
  }

  return {
    ok: true,
    userId: user.id,
    adminClient: createSupabaseAdminClient(),
  };
}
