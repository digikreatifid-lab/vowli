import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { validateInvitationPublishReadiness } from "@/lib/payments/pricing";
import { getThemeDefinition } from "@/themes/registry";
import { tierAllows } from "@/lib/tiers";
import {
  createStarterInvitationContent,
  invitationContentSchema,
  sanitizeSlug,
  slugSchema,
} from "@/lib/validators";

/**
 * "Pesanan Cepat": admin membuat akun customer + draf undangan terisi sekaligus.
 * Foto diunggah terpisah (presign admin) lalu ditempelkan lewat PATCH.
 */

const createSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().max(120).default(""),
  wa: z.string().trim().max(30).default(""),
  password: z.string().min(8).max(72).optional(),
  tier: z.enum(["lite", "pro", "gold"]).default("pro"),
  content: z.record(z.string(), z.unknown()),
});

const photosSchema = z.object({
  invitation_id: z.string().uuid(),
  cover: z.string().url().optional(),
  quote: z.string().url().optional(),
  bride: z.string().url().optional(),
  groom: z.string().url().optional(),
  love_story: z.string().url().optional(),
  closing: z.string().url().optional(),
  gallery: z.array(z.string().url()).max(15).optional(),
});

function forbidden(reason: string) {
  const status = reason === "unauthenticated" ? 401 : 403;
  return NextResponse.json(
    { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
    { status },
  );
}

function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = crypto.randomBytes(10);
  for (let i = 0; i < 10; i += 1) out += alphabet[bytes[i]! % alphabet.length];
  return out;
}

export async function POST(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Data tidak valid." } },
      { status: 400 },
    );
  }
  const req = parsed.data;

  // Data kosong tidak boleh diisi data contoh (rekening/nama palsu): blok data harus lengkap
  // per bagian, sedangkan bagian yang tidak disebut memakai bawaan.
  const merged = { ...createStarterInvitationContent(), ...req.content } as Record<string, unknown>;
  const content = invitationContentSchema.safeParse(merged);
  if (!content.success) {
    const issue = content.error.issues[0];
    return NextResponse.json(
      {
        error: {
          code: "CONTENT_INVALID",
          message: `Data undangan belum valid: ${issue?.path.join(".") ?? ""} ${issue?.message ?? ""}`.trim(),
        },
      },
      { status: 422 },
    );
  }

  const theme = getThemeDefinition(content.data.theme_id);
  if (!theme || !tierAllows(req.tier, theme.minTier)) {
    return NextResponse.json(
      { error: { code: "TIER_THEME_MISMATCH", message: "Tema yang dipilih memerlukan paket yang lebih tinggi." } },
      { status: 422 },
    );
  }

  const password = req.password ?? generatePassword();
  let ownerId: string | null = null;
  let accountCreated = true;

  const created = await admin.adminClient.auth.admin.createUser({
    email: req.email,
    password,
    email_confirm: true,
    user_metadata: {
      name: req.name || content.data.couple.bride.nick + " & " + content.data.couple.groom.nick,
      phone: req.wa,
    },
  });

  if (created.error || !created.data.user) {
    const msg = created.error?.message ?? "";
    if (/already|registered|exists/i.test(msg)) {
      // Akun sudah ada: pakai akun itu (password lama tidak diubah).
      accountCreated = false;
      for (let page = 1; page <= 10 && !ownerId; page += 1) {
        const list = await admin.adminClient.auth.admin.listUsers({ page, perPage: 200 });
        const hit = list.data?.users.find((u) => u.email?.toLowerCase() === req.email);
        if (hit) ownerId = hit.id;
        if (!list.data || list.data.users.length < 200) break;
      }
      if (!ownerId) {
        return NextResponse.json(
          { error: { code: "ACCOUNT_LOOKUP_FAILED", message: "Email sudah terdaftar tetapi akunnya tidak ditemukan." } },
          { status: 409 },
        );
      }
    } else {
      return NextResponse.json(
        { error: { code: "ACCOUNT_CREATE_FAILED", message: msg || "Gagal membuat akun customer." } },
        { status: 500 },
      );
    }
  } else {
    ownerId = created.data.user.id;
  }

  const baseSlug =
    sanitizeSlug(`${content.data.couple.bride.nick}-${content.data.couple.groom.nick}`) || "undangan-kami";
  let slug = "";
  let invitationId = "";
  let previewToken: string | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = `${baseSlug}${attempt === 0 ? "" : `-${crypto.randomBytes(2).toString("hex")}`}`;
    if (!slugSchema.safeParse(candidate).success) continue;
    const { data, error } = await admin.adminClient
      .from("invitations")
      .insert({
        owner_id: ownerId!,
        slug: candidate,
        theme_id: content.data.theme_id,
        tier: req.tier,
        content_json: content.data,
        quick_order_by: admin.userId,
        customer_email: req.email,
        customer_name: req.name || null,
        customer_wa: req.wa.replace(/[^0-9+]/g, "") || null,
      })
      .select("id, slug, preview_token")
      .single();
    if (!error && data) {
      slug = data.slug;
      invitationId = data.id;
      previewToken = data.preview_token ?? null;
      break;
    }
    if (error && !/duplicate|unique/i.test(error.message)) {
      return NextResponse.json(
        { error: { code: "CREATE_FAILED", message: error.message } },
        { status: 500 },
      );
    }
  }
  if (!invitationId) {
    return NextResponse.json(
      { error: { code: "SLUG_TAKEN", message: "Alamat undangan bentrok. Ubah nama panggilan lalu coba lagi." } },
      { status: 409 },
    );
  }

  return NextResponse.json(
    {
      invitationId,
      slug,
      previewToken,
      email: req.email,
      password: accountCreated ? password : null,
      accountCreated,
      warnings: validateInvitationPublishReadiness(content.data),
    },
    { status: 201 },
  );
}

export async function PATCH(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = photosSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Data foto tidak valid." } },
      { status: 400 },
    );
  }
  const p = parsed.data;

  const { data: row } = await admin.adminClient
    .from("invitations")
    .select("content_json")
    .eq("id", p.invitation_id)
    .maybeSingle();
  if (!row) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }

  const next = invitationContentSchema.safeParse(row.content_json);
  if (!next.success) {
    return NextResponse.json(
      { error: { code: "CONTENT_INVALID", message: "Data undangan tidak terbaca." } },
      { status: 422 },
    );
  }
  const c = next.data;
  const base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(/\/+$/, "");
  const allUrls = [p.cover, p.quote, p.bride, p.groom, p.love_story, p.closing, ...(p.gallery ?? [])].filter(
    (u): u is string => Boolean(u),
  );
  if (base && allUrls.some((u) => !u.startsWith(`${base}/invitations/${p.invitation_id}/`))) {
    return NextResponse.json(
      { error: { code: "FOREIGN_MEDIA", message: "Alamat foto bukan dari penyimpanan Vowli." } },
      { status: 422 },
    );
  }

  if (p.cover) c.cover.photo_url = p.cover;
  if (p.quote) c.quote.photo_url = p.quote;
  if (p.bride) c.couple.bride.photo_url = p.bride;
  if (p.groom) c.couple.groom.photo_url = p.groom;
  if (p.love_story) c.love_story.photo_url = p.love_story;
  if (p.closing) c.closing.photo_url = p.closing;
  if (p.gallery) c.gallery.photos = p.gallery;

  const { error } = await admin.adminClient
    .from("invitations")
    .update({ content_json: c })
    .eq("id", p.invitation_id);
  if (error) {
    return NextResponse.json({ error: { code: "DB_ERROR", message: error.message } }, { status: 500 });
  }
  return NextResponse.json({ updated: true }, { status: 200 });
}

/** Daftar Pesanan Cepat + status pembayaran, untuk dipantau admin. */
export async function GET() {
  const admin = await verifyAdminSession();
  if (!admin.ok) return forbidden(admin.reason);

  const { data: rows, error } = await admin.adminClient
    .from("invitations")
    .select(
      "id, slug, theme_id, tier, status, expires_at, created_at, content_json, customer_email, customer_name, customer_wa",
    )
    .not("quick_order_by", "is", null)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    return NextResponse.json({ error: { code: "DB_ERROR", message: error.message } }, { status: 500 });
  }

  const ids = (rows ?? []).map((r) => r.id);
  const txByInv = new Map<string, { status: string; gross_amount: number; paid_at: string | null }[]>();
  if (ids.length > 0) {
    const { data: txs } = await admin.adminClient
      .from("transactions")
      .select("invitation_id, status, gross_amount, paid_at, created_at")
      .in("invitation_id", ids)
      .order("created_at", { ascending: false });
    for (const t of txs ?? []) {
      if (!t.invitation_id) continue;
      const list = txByInv.get(t.invitation_id) ?? [];
      list.push({ status: t.status, gross_amount: t.gross_amount, paid_at: t.paid_at });
      txByInv.set(t.invitation_id, list);
    }
  }

  const orders = (rows ?? []).map((r) => {
    const txs = txByInv.get(r.id) ?? [];
    const paid = txs.find((t) => t.status === "paid");
    const pending = txs.some((t) => t.status === "pending");
    const content = invitationContentSchema.safeParse(r.content_json);
    const title = content.success
      ? `${content.data.couple.bride.nick} & ${content.data.couple.groom.nick}`
      : r.slug;
    const payState: "paid" | "pending" | "unpaid" | "expired" =
      r.status === "expired" ? "expired" : r.status === "active" || paid ? "paid" : pending ? "pending" : "unpaid";
    return {
      id: r.id,
      slug: r.slug,
      title,
      theme_id: r.theme_id,
      tier: r.tier,
      status: r.status,
      expires_at: r.expires_at,
      created_at: r.created_at,
      customer_email: r.customer_email,
      customer_name: r.customer_name,
      customer_wa: r.customer_wa,
      payState,
      country: content.success ? (content.data.meta.country ?? "id") : "id",
      paidAmount: paid?.gross_amount ?? null,
      paidAt: paid?.paid_at ?? null,
    };
  });

  return NextResponse.json({ orders }, { status: 200 });
}
