import { NextResponse } from "next/server";
import { dbErrorResponse } from "@/lib/http/dbError";
import { buildRsvpCsvContent } from "@/lib/rsvp/csv";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "INVITATION_NOT_ACTIVE",
          message: "Export CSV Buku Tamu terkunci pada undangan draf.",
        },
      },
      { status: 403 },
    );
  }

  const { id } = await context.params;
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

  const { data: inv } = await supabase
    .from("invitations")
    .select("id, slug, status")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!inv) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }

  if (inv.status !== "active") {
    return NextResponse.json(
      {
        error: {
          code: "INVITATION_NOT_ACTIVE",
          message: "Export CSV Buku Tamu hanya terbuka setelah undangan aktif.",
        },
      },
      { status: 403 },
    );
  }

  let { data: rsvpRows, error } = (await supabase
    .from("rsvps")
    .select("guest_name, attendance, pax, message, is_hidden, dietary, created_at")
    .eq("invitation_id", inv.id)
    .order("created_at", { ascending: false })) as { data: Array<Record<string, unknown>> | null; error: { message: string } | null };
  if (error) {
    // Kolom dietary belum ada (migrasi 41 belum dijalankan): ekspor tanpa kolom itu.
    ({ data: rsvpRows, error } = (await supabase
      .from("rsvps")
      .select("guest_name, attendance, pax, message, is_hidden, created_at")
      .eq("invitation_id", inv.id)
      .order("created_at", { ascending: false })) as { data: Array<Record<string, unknown>> | null; error: { message: string } | null });
  }

  if (error) {
    return dbErrorResponse({
      code: "DB_ERROR",
      message: "Gagal memuat data. Coba muat ulang halaman.",
      error: error as never,
      status: 500,
      context: "api/invitations/[id]/rsvps/export/route.ts DB_ERROR",
    });
  }

  const csv = buildRsvpCsvContent((rsvpRows ?? []) as never);
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rsvp-${inv.slug}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
