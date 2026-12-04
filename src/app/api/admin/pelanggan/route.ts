import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { readJsonBody } from "@/lib/http/readJsonBody";

function forbidden(reason: string) {
  return NextResponse.json(
    { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
    { status: reason === "unauthenticated" ? 401 : 403 },
  );
}

/** Daftar pendaftar + tahap perjalanannya, untuk follow up lewat WhatsApp. */
export async function GET() {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);

  const { data: profiles, error } = await admin.adminClient
    .from("profiles")
    .select("id, name, email, phone, role, created_at")
    .neq("role", "admin")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) {
    return NextResponse.json({ error: { code: "DB_ERROR", message: error.message } }, { status: 500 });
  }

  const ids = (profiles ?? []).map((p) => p.id);
  const stats = new Map<string, { draft: number; active: number; expired: number }>();
  const pendingOwners = new Set<string>();
  const paidTotals = new Map<string, number>();
  if (ids.length > 0) {
    const { data: invs } = await admin.adminClient
      .from("invitations")
      .select("owner_id, status")
      .in("owner_id", ids);
    for (const i of invs ?? []) {
      const cur = stats.get(i.owner_id) ?? { draft: 0, active: 0, expired: 0 };
      cur[i.status] += 1;
      stats.set(i.owner_id, cur);
    }
    const { data: txs } = await admin.adminClient
      .from("transactions")
      .select("user_id, status, gross_amount")
      .in("status", ["pending", "paid"])
      .in("user_id", ids);
    for (const t of txs ?? []) {
      if (t.status === "pending") pendingOwners.add(t.user_id);
      else paidTotals.set(t.user_id, (paidTotals.get(t.user_id) ?? 0) + t.gross_amount);
    }
  }

  const customers = (profiles ?? []).map((p) => {
    const st = stats.get(p.id) ?? { draft: 0, active: 0, expired: 0 };
    const stage: "no_invitation" | "draft" | "pending" | "active" | "expired" =
      st.active > 0
        ? "active"
        : pendingOwners.has(p.id)
          ? "pending"
          : st.draft > 0
            ? "draft"
            : st.expired > 0
              ? "expired"
              : "no_invitation";
    return {
      id: p.id,
      name: p.name,
      email: p.email,
      phone: p.phone,
      role: p.role,
      created_at: p.created_at,
      invitations: st.draft + st.active + st.expired,
      paid_total: paidTotals.get(p.id) ?? 0,
      stage,
    };
  });
  return NextResponse.json({ customers }, { status: 200 });
}

const patchSchema = z.object({
  user_id: z.string().uuid(),
  action: z.enum(["set_phone", "reset_password"]),
  phone: z.string().trim().max(30).optional(),
});

function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(10);
  let out = "";
  for (let i = 0; i < 10; i += 1) out += alphabet[bytes[i]! % alphabet.length];
  return out;
}

/** Admin menambah nomor WA pendaftar lama, atau membuat password baru bila customer tidak bisa menerima email. */
export async function PATCH(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Permintaan tidak valid." } },
      { status: 400 },
    );
  }
  const req = parsed.data;

  const { data: target } = await admin.adminClient
    .from("profiles")
    .select("id, role")
    .eq("id", req.user_id)
    .maybeSingle();
  if (!target || target.role === "admin") {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Pelanggan tidak ditemukan." } },
      { status: 404 },
    );
  }

  if (req.action === "set_phone") {
    const phone = (req.phone ?? "").replace(/[^0-9+]/g, "").slice(0, 20) || null;
    const { error } = await admin.adminClient.from("profiles").update({ phone }).eq("id", req.user_id);
    if (error) {
      return NextResponse.json({ error: { code: "DB_ERROR", message: error.message } }, { status: 500 });
    }
    return NextResponse.json({ phone }, { status: 200 });
  }

  const password = generatePassword();
  const { error } = await admin.adminClient.auth.admin.updateUserById(req.user_id, { password });
  if (error) {
    return NextResponse.json(
      { error: { code: "RESET_FAILED", message: error.message } },
      { status: 500 },
    );
  }
  return NextResponse.json({ password }, { status: 200 });
}
