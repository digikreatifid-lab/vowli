import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { COUNTRY_COOKIE, resolveAccountCountry } from "@/lib/accountCountry";
import { authPrefix } from "@/lib/i18n/auth";
import { getPublicOrigin } from "@/lib/http/publicOrigin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  const cookieHeader = request.headers.get("cookie") ?? "";
  const m = new RegExp(`(?:^|;\\s*)${COUNTRY_COOKIE}=([a-z]{2})`).exec(cookieHeader);
  const prefix = authPrefix(resolveAccountCountry({ cookieCountry: m?.[1] ?? null }));
  return NextResponse.redirect(new URL(`${prefix}/login`, getPublicOrigin(request)), {
    status: 303,
  });
}
