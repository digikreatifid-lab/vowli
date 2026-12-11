import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { normalizeIndonesianPhone } from "@/lib/format";
import { readJsonBody } from "@/lib/http/readJsonBody";

const STAGES = ["new", "contacted", "interested", "trial", "waiting_payment", "won", "lost"] as const;

function forbidden(reason: string) {
  return NextResponse.json(
    { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
    { status: reason === "unauthenticated" ? 401 : 403 },
  );
}
const dbError = () =>
  NextResponse.json({ error: { code: "DB_ERROR", message: "Gagal memproses data. Coba lagi." } }, { status: 500 });

/** Daftar lead + penanda apakah nomornya sudah mendaftar / sudah bayar. */
export async function GET() {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);

  const { data: leads, error } = await admin.adminClient
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) return dbError();

  const { data: profiles } = await admin.adminClient
    .from("profiles")
    .select("id, phone")
    .not("phone", "is", null)
    .limit(5000);
  const byPhone = new Map<string, string>();
  for (const p of profiles ?? []) {
    const n = normalizeIndonesianPhone(p.phone ?? "");
    if (n) byPhone.set(n, p.id);
  }
  const ownerIds = [...new Set([...byPhone.values()])];
  const paidOwners = new Set<string>();
  if (ownerIds.length > 0) {
    const { data: txs } = await admin.adminClient
      .from("transactions")
      .select("user_id")
      .eq("status", "paid")
      .in("user_id", ownerIds.slice(0, 1000));
    for (const t of txs ?? []) paidOwners.add(t.user_id);
  }

  return NextResponse.json({
    leads: (leads ?? []).map((l) => {
      const uid = byPhone.get(l.phone);
      return { ...l, registered: Boolean(uid), paid: uid ? paidOwners.has(uid) : false };
    }),
  });
}

const createSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(6).max(30),
  interest: z.enum(["pengantin", "wo", "lainnya"]).default("pengantin"),
  message: z.string().trim().max(500).optional(),
  source: z.string().trim().max(40).default("manual"),
});

/** Tambah lead manual, mis. dari chat WA atau telepon. */
export async function POST(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);
  const parsed = createSchema.safeParse(await readJsonBody(request).catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Data lead tidak valid." } }, { status: 400 });
  }
  const phone = normalizeIndonesianPhone(parsed.data.phone);
  if (!phone) {
    return NextResponse.json({ error: { code: "INVALID_PHONE", message: "Nomor WhatsApp belum benar." } }, { status: 400 });
  }
  const { error } = await admin.adminClient.from("leads").insert({
    name: parsed.data.name,
    phone,
    interest: parsed.data.interest,
    message: parsed.data.message || null,
    source: parsed.data.source,
    last_contact_at: new Date().toISOString(),
  });
  if (error) {
    const dup = error.code === "23505";
    return NextResponse.json(
      { error: { code: dup ? "DUPLICATE" : "DB_ERROR", message: dup ? "Nomor ini sudah ada di daftar lead." : "Gagal menyimpan lead." } },
      { status: dup ? 409 : 500 },
    );
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}

const patchSchema = z.object({
  id: z.string().uuid(),
  stage: z.enum(STAGES).optional(),
  admin_note: z.string().max(2000).optional(),
  mark_contacted: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);
  const parsed = patchSchema.safeParse(await readJsonBody(request).catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Data tidak valid." } }, { status: 400 });
  }
  const { id, stage, admin_note, mark_contacted } = parsed.data;
  const patch: { stage?: string; admin_note?: string; last_contact_at?: string } = {};
  if (stage) patch.stage = stage;
  if (admin_note !== undefined) patch.admin_note = admin_note;
  if (mark_contacted) patch.last_contact_at = new Date().toISOString();

  if (mark_contacted && !stage) {
    // Tombol Chat WA: lead baru otomatis naik ke "Sudah dihubungi".
    const { data: cur } = await admin.adminClient.from("leads").select("stage").eq("id", id).maybeSingle();
    if (cur?.stage === "new") patch.stage = "contacted";
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ ok: true });
  const { error } = await admin.adminClient.from("leads").update(patch).eq("id", id);
  if (error) return dbError();
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "ID tidak valid." } }, { status: 400 });
  }
  const { error } = await admin.adminClient.from("leads").delete().eq("id", id);
  if (error) return dbError();
  return NextResponse.json({ ok: true });
}
