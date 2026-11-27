import { NextResponse } from "next/server";
import { LOCAL_DEMO_PREVIEW_TOKEN } from "@/lib/invitations/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        previewToken: LOCAL_DEMO_PREVIEW_TOKEN,
        previewExpiresAt: new Date(Date.now() + 48 * 3_600_000).toISOString(),
      },
      { status: 200 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }

  const { data, error } = await supabase.rpc("regenerate_preview_token", {
    p_invitation_id: id,
  });

  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }

  const record = data as Record<string, unknown>;
  return NextResponse.json(
    {
      slug: String(record.slug ?? ""),
      previewToken: String(record.preview_token ?? ""),
      previewExpiresAt: String(record.preview_expires_at ?? ""),
    },
    { status: 200 },
  );
}
