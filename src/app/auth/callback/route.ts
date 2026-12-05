import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/http/safeNextPath";
import { getPublicOrigin } from "@/lib/http/publicOrigin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const safeNext = safeNextPath(requestUrl.searchParams.get("next"));

  if (code && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      // Tautan kedaluwarsa atau dibuka di browser berbeda dari tempat meminta.
      // Email biasanya SUDAH terkonfirmasi oleh Supabase; sesi saja yang gagal dibuat di browser ini.
      const target = safeNext.startsWith("/atur-password")
        ? "/lupa-password?expired=1"
        : `/login?confirmed=1&next=${encodeURIComponent(safeNext)}`;
      return NextResponse.redirect(new URL(target, getPublicOrigin(request)));
    }
  }

  return NextResponse.redirect(new URL(safeNext, getPublicOrigin(request)));
}
