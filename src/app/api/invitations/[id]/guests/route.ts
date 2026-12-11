import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { dbErrorResponse } from "@/lib/http/dbError";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { guestBulkInputSchema, parseBulkGuestNames } from "@/lib/validators";

const patchGuestSchema = z.object({
  guest_id: z.string().uuid(),
  is_sent: z.boolean(),
});

const deleteGuestSchema = z.object({
  guest_id: z.string().uuid(),
});

async function verifyActiveOwnerInvitation(invitationId: string) {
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
    .select("id, owner_id, status")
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

  // Payment Gate Wajib: Tolak HTTP 403 selama status !== 'active'
  if (inv.status !== "active") {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          error: {
            code: "INVITATION_NOT_ACTIVE",
            message:
              "Generator Pesan WhatsApp terkunci hingga pembayaran undangan selesai diverifikasi.",
          },
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true as const, supabase, invitationId: inv.id };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "INVITATION_NOT_ACTIVE",
          message: "Generator WA terkunci pada undangan draf.",
        },
      },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const authCheck = await verifyActiveOwnerInvitation(id);
  if (!authCheck.ok) return authCheck.response;

  const { data, error } = await authCheck.supabase
    .from("guests")
    .select("id, name, phone, is_sent, qr_token, checked_in_at, created_at")
    .eq("invitation_id", authCheck.invitationId)
    .order("created_at", { ascending: false });

  if (error) {
    return dbErrorResponse({
      code: "DB_ERROR",
      message: "Gagal memuat data. Coba muat ulang halaman.",
      error: error,
      status: 500,
      context: "api/invitations/[id]/guests/route.ts DB_ERROR",
    });
  }

  return NextResponse.json({ guests: data ?? [] }, { status: 200 });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "INVITATION_NOT_ACTIVE",
          message: "Generator WA terkunci pada undangan draf.",
        },
      },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const authCheck = await verifyActiveOwnerInvitation(id);
  if (!authCheck.ok) return authCheck.response;

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = guestBulkInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Daftar nama tamu tidak valid." } },
      { status: 400 },
    );
  }

  const names = parseBulkGuestNames(parsed.data.raw_names);
  if (names.length === 0) {
    return NextResponse.json(
      { error: { code: "EMPTY_NAMES", message: "Masukkan minimal satu nama tamu." } },
      { status: 400 },
    );
  }

  const rowsToInsert = names.map((name) => ({
    invitation_id: authCheck.invitationId,
    name,
    is_sent: false,
  }));

  const { data, error } = await authCheck.supabase
    .from("guests")
    .insert(rowsToInsert)
    .select("id, name, is_sent, qr_token");

  if (error?.message?.includes("GUEST_LIMIT_REACHED")) {
    return NextResponse.json(
      { error: { code: "GUEST_LIMIT_REACHED", message: "Daftar tamu sudah mencapai batas 5.000 nama." } },
      { status: 422 },
    );
  }
  if (error) {
    return dbErrorResponse({
      code: "INSERT_FAILED",
      message: "Gagal menyimpan data. Coba lagi.",
      error: error,
      status: 500,
      context: "api/invitations/[id]/guests/route.ts INSERT_FAILED",
    });
  }

  return NextResponse.json({ guests: data ?? [] }, { status: 201 });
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
  const authCheck = await verifyActiveOwnerInvitation(id);
  if (!authCheck.ok) return authCheck.response;

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = patchGuestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Parameter pembaruan tamu tidak valid." } },
      { status: 400 },
    );
  }

  const { error } = await authCheck.supabase
    .from("guests")
    .update({ is_sent: parsed.data.is_sent })
    .eq("id", parsed.data.guest_id)
    .eq("invitation_id", authCheck.invitationId);

  if (error) {
    return dbErrorResponse({
      code: "UPDATE_FAILED",
      message: "Gagal menyimpan perubahan. Coba lagi.",
      error: error,
      status: 500,
      context: "api/invitations/[id]/guests/route.ts UPDATE_FAILED",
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
  const authCheck = await verifyActiveOwnerInvitation(id);
  if (!authCheck.ok) return authCheck.response;

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = deleteGuestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "ID tamu tidak valid." } },
      { status: 400 },
    );
  }

  const { error } = await authCheck.supabase
    .from("guests")
    .delete()
    .eq("id", parsed.data.guest_id)
    .eq("invitation_id", authCheck.invitationId);

  if (error) {
    return dbErrorResponse({
      code: "DELETE_FAILED",
      message: "Gagal menghapus data. Coba lagi.",
      error: error,
      status: 500,
      context: "api/invitations/[id]/guests/route.ts DELETE_FAILED",
    });
  }

  return NextResponse.json({ deleted: true }, { status: 200 });
}
