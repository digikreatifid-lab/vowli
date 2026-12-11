import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { articleInputSchema } from "@/lib/blog/schema";
import { readJsonBody } from "@/lib/http/readJsonBody";

const forbidden = (reason: string) =>
  NextResponse.json(
    { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
    { status: reason === "unauthenticated" ? 401 : 403 },
  );

export async function GET() {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);
  const { data, error } = await admin.adminClient
    .from("articles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    return NextResponse.json({ error: { code: "DB_ERROR", message: "Gagal memuat artikel." } }, { status: 500 });
  }
  return NextResponse.json({ articles: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);
  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = articleInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Data artikel tidak valid." } },
      { status: 400 },
    );
  }
  const { data, error } = await admin.adminClient.from("articles").insert(parsed.data).select("*").single();
  if (error || !data) {
    const dup = error?.code === "23505";
    return NextResponse.json(
      { error: { code: dup ? "SLUG_TAKEN" : "DB_ERROR", message: dup ? "Alamat artikel sudah dipakai." : "Gagal menyimpan artikel." } },
      { status: dup ? 409 : 500 },
    );
  }
  return NextResponse.json({ article: data }, { status: 201 });
}
