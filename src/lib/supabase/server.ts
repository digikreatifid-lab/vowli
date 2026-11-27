import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

interface CookieEntry {
  name: string;
  value: string;
  options: CookieOptions;
}

export async function createSupabaseServerClient(): Promise<SupabaseClient<Database>> {
  const env = getPublicEnv();
  const cookieStore = await cookies();

  const client = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieEntry[]) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Dipanggil dari Server Component murni; penyegaran sesi ditangani middleware
          }
        },
      },
    },
  );

  return client as unknown as SupabaseClient<Database>;
}

/**
 * Klien anon tanpa cookie untuk pembacaan SSR publik (/[slug] & /preview/[slug])
 * sehingga halaman publik dapat di-cache aman tanpa kebocoran sesi pengguna.
 */
export function createSupabaseAnonPublicClient(): SupabaseClient<Database> {
  const env = getPublicEnv();
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
