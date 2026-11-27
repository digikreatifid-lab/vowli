import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { dbErrorResponse } from "@/lib/http/dbError";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

const patchRsvpSchema = z.object({
  rsvp_id: z.string().uuid(),
  is_hidden: z.boolean(),
});

const deleteRsvpSchema = z.object({
  rsvp_id: z.string().uuid(),
});

async function requireActiveInvitationOwner(invitationId: string) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
        { status: 401 },
      ),
    };
  }

  const { data: inv } = await supabase
    .from("invitations")
    .select("id, slug, status")
    .eq("id", invitationId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!inv) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
        { status: 404 },
      ),
    };
  }

  if (inv.status !== "active") {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          error: {
            code: "INVITATION_NOT_ACTIVE",
            message: "Moderasi Buku Tamu hanya terbuka setelah undangan aktif.",
          },
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true as const, supabase, invitation: inv };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_ACTIVE", message: "Undangan belum aktif." } },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const check = await requireActiveInvitationOwner(id);
  if (!check.ok) return check.response;

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = patchRsvpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Parameter moderasi tidak valid." } },
      { status: 400 },
    );
  }

  const { error } = await check.supabase
    .from("rsvps")
    .update({ is_hidden: parsed.data.is_hidden })
    .eq("id", parsed.data.rsvp_id)
    .eq("invitation_id", check.invitation.id);

  if (error) {
    return dbErrorResponse({
      code: "UPDATE_FAILED",
      message: "Gagal menyimpan perubahan. Coba lagi.",
      error: error,
      status: 500,
      context: "api/invitations/[id]/rsvps/route.ts UPDATE_FAILED",
    });
  }

  return NextResponse.json({ updated: true }, { status: 200 });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_ACTIVE", message: "Undangan belum aktif." } },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const check = await requireActiveInvitationOwner(id);
  if (!check.ok) return check.response;

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = deleteRsvpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "ID ucapan tidak valid." } },
      { status: 400 },
    );
  }

  const { error } = await check.supabase
    .from("rsvps")
    .delete()
    .eq("id", parsed.data.rsvp_id)
    .eq("invitation_id", check.invitation.id);

  if (error) {
    return dbErrorResponse({
      code: "DELETE_FAILED",
      message: "Gagal menghapus data. Coba lagi.",
      error: error,
      status: 500,
      context: "api/invitations/[id]/rsvps/route.ts DELETE_FAILED",
    });
  }

  return NextResponse.json({ deleted: true }, { status: 200 });
}
