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

const KNOWN_COUNTRIES = ["id", "my", "sg", "uk", "us", "ae"];

/** Negara pelanggan: dari data akun atau undangan; bila kosong ditebak dari kode negara nomor WA. */
function guessCountry(raw: string | null, phone: string | null): string {
  if (raw && KNOWN_COUNTRIES.includes(raw)) return raw;
  const d = (phone ?? "").replace(/[^0-9]/g, "");
  if (d.startsWith("60")) return "my";
  if (d.startsWith("65")) return "sg";
  if (d.startsWith("971")) return "ae";
  if (d.startsWith("44")) return "uk";
  return "id";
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

  // Email, nomor, dan negara dilengkapi dari akun login (auth.users), supaya akun yang profilnya belum
  // terisi (mis. sebelum migrasi 35) tetap punya email untuk follow up dan reset password.
  const authInfo = new Map<string, { email: string | null; phone: string | null; country: string | null }>();
  try {
    const { data: au } = await admin.adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
    for (const u of au?.users ?? []) {
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
      const phone = typeof meta.phone === "string" ? meta.phone.replace(/[^0-9+]/g, "").slice(0, 20) : "";
      authInfo.set(u.id, {
        email: u.email ?? null,
        phone: phone || null,
        country: typeof meta.country === "string" ? meta.country : null,
      });
    }
  } catch {
    /* tanpa data login, tampilkan apa adanya dari profil */
  }

  const ids = (profiles ?? []).map((p) => p.id);
  const invCountry = new Map<string, string>();
  const stats = new Map<string, { draft: number; active: number; expired: number }>();
  const pendingOwners = new Set<string>();
  const paidTotals = new Map<string, number>();
  const paidForeign = new Map<string, string[]>();
  if (ids.length > 0) {
    const { data: invs } = await admin.adminClient
      .from("invitations")
      .select("owner_id, status, country:content_json->meta->>country")
      .in("owner_id", ids);
    for (const i of (invs ?? []) as unknown as Array<{ owner_id: string; status: "draft" | "active" | "expired"; country: string | null }>) {
      if (i.country && !invCountry.has(i.owner_id)) invCountry.set(i.owner_id, i.country);
      const cur = stats.get(i.owner_id) ?? { draft: 0, active: 0, expired: 0 };
      cur[i.status] += 1;
      stats.set(i.owner_id, cur);
    }
    const { data: txs } = await admin.adminClient
      .from("transactions")
      .select("user_id, status, gross_amount, gateway_provider, addons_json")
      .in("status", ["pending", "paid"])
      .in("user_id", ids);
    for (const t of txs ?? []) {
      if (t.status === "pending") pendingOwners.add(t.user_id);
      else if ((t.gateway_provider === "stripe" || t.gateway_provider === "dodo")) {
        // Nominal Stripe dalam sen/penny, jadi tidak dijumlahkan dengan rupiah.
        const d = (t.addons_json as Record<string, unknown> | null)?.display;
        if (typeof d === "string") paidForeign.set(t.user_id, [...(paidForeign.get(t.user_id) ?? []), d]);
      } else paidTotals.set(t.user_id, (paidTotals.get(t.user_id) ?? 0) + t.gross_amount);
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
    const au = authInfo.get(p.id);
    const phone = p.phone ?? au?.phone ?? null;
    const email = p.email ?? au?.email ?? null;
    const country = guessCountry(au?.country ?? invCountry.get(p.id) ?? null, phone);
    return {
      id: p.id,
      name: p.name,
      email,
      phone,
      country,
      paid_foreign: paidForeign.get(p.id) ?? [],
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
  // Email dari akun login bila profil belum punya (akun luar negeri lama).
  const { data: au } = await admin.adminClient.auth.admin.getUserById(req.user_id);
  const meta = (au?.user?.user_metadata ?? {}) as Record<string, unknown>;
  return NextResponse.json(
    {
      password,
      email: au?.user?.email ?? null,
      country: guessCountry(typeof meta.country === "string" ? meta.country : null, null),
    },
    { status: 200 },
  );
}
