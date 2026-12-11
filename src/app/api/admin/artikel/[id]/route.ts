import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { articleInputSchema } from "@/lib/blog/schema";
import { readJsonBody } from "@/lib/http/readJsonBody";

const forbidden = (reason: string) =>
  NextResponse.json(
    { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
    { status: reason === "unauthenticated" ? 401 : 403 },
  );
const idSchema = z.string().uuid();

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Artikel tidak ditemukan." } }, { status: 404 });
  }
  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = articleInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Data artikel tidak valid." } },
      { status: 400 },
    );
  }
  const { data, error } = await admin.adminClient.from("articles").update(parsed.data).eq("id", id).select("*").maybeSingle();
  if (error) {
    const dup = error.code === "23505";
    return NextResponse.json(
      { error: { code: dup ? "SLUG_TAKEN" : "DB_ERROR", message: dup ? "Alamat artikel sudah dipakai." : "Gagal menyimpan artikel." } },
      { status: dup ? 409 : 500 },
    );
  }
  if (!data) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Artikel tidak ditemukan." } }, { status: 404 });
  }
  return NextResponse.json({ article: data });
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Artikel tidak ditemukan." } }, { status: 404 });
  }
  const { error } = await admin.adminClient.from("articles").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: { code: "DB_ERROR", message: "Gagal menghapus artikel." } }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
