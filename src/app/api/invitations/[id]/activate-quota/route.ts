import { NextResponse } from "next/server";
import { validateInvitationPublishReadiness } from "@/lib/payments/pricing";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { parseInvitationContent } from "@/lib/validators";

/**
 * Mengaktifkan undangan draf milik WO dengan memotong 1 saldo kuota secara atomik
 * lewat RPC PostgreSQL `activate_invitation_with_wo_quota` (SELECT ... FOR UPDATE).
 * Dipanggil sebagai user terautentikasi agar auth.uid() = pemilik akun WO.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
      { status: 503 },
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
    .select("id, status, content_json")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!inv) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }

  const content = parseInvitationContent(inv.content_json);
  const readinessIssues = validateInvitationPublishReadiness(content);
  if (readinessIssues.length > 0) {
    return NextResponse.json(
      {
        error: {
          code: "CHECKLIST_INCOMPLETE",
          message: readinessIssues[0]!,
          details: readinessIssues,
        },
      },
      { status: 422 },
    );
  }

  const { data: rpcResult, error } = await supabase.rpc("activate_invitation_with_wo_quota", {
    p_invitation_id: inv.id,
  });

  if (error) {
    const msg = error.message || "";
    if (msg.includes("NOT_A_RESELLER")) {
      return NextResponse.json(
        {
          error: {
            code: "NOT_A_RESELLER",
            message: "Akun Anda belum memiliki paket kuota Reseller / Wedding Organizer.",
          },
        },
        { status: 403 },
      );
    }
    if (msg.includes("QUOTA_INSUFFICIENT")) {
      return NextResponse.json(
        {
          error: {
            code: "QUOTA_INSUFFICIENT",
            message: "Saldo kuota WO Anda 0. Silakan isi ulang paket 10 atau 25 kuota.",
          },
        },
        { status: 402 },
      );
    }
    if (msg.includes("QUOTA_EXPIRED")) {
      return NextResponse.json(
        {
          error: {
            code: "QUOTA_EXPIRED",
            message: "Masa berlaku saldo kuota WO Anda telah berakhir.",
          },
        },
        { status: 402 },
      );
    }
    if (msg.includes("INVITATION_NOT_DRAFT")) {
      return NextResponse.json(
        {
          error: {
            code: "INVITATION_NOT_DRAFT",
            message: "Undangan ini sudah aktif dan tidak memotong kuota lagi.",
          },
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { error: { code: "ACTIVATION_FAILED", message: "Gagal mengaktifkan kuota WO." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ activation: rpcResult }, { status: 200 });
}
