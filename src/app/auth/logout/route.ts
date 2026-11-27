import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicOrigin } from "@/lib/http/publicOrigin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/login", getPublicOrigin(request)), {
    status: 303,
  });
}
