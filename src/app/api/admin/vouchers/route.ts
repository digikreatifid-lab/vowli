import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";

const createVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3)
    .max(32)
    .regex(/^[A-Z0-9_-]+$/),
  description: z.string().trim().max(180).default(""),
  discount_type: z.enum(["fixed", "percent"]),
  discount_value: z.number().int().positive(),
  applicable_items: z
    .array(z.enum(["lite", "pro", "gold", "renew_1y", "quota_10", "quota_25"]))
    .min(1)
    .default(["pro"]),
  max_uses: z.number().int().positive().nullable().default(null),
  /** Tanggal terakhir berlaku (YYYY-MM-DD, zona WIB). Kosong = tanpa batas. */
  expires_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  is_active: z.boolean().default(true),
});

const toggleVoucherSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(32),
  is_active: z.boolean(),
});

export async function POST(request: Request) {
  const adminCheck = await verifyAdminSession();
  if (!adminCheck.ok) {
    const status = adminCheck.reason === "unauthenticated" ? 401 : 403;
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
      { status },
    );
  }

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = createVoucherSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Format kode promo belum valid." } },
      { status: 400 },
    );
  }

  if (parsed.data.discount_type === "percent" && parsed.data.discount_value > 100) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Persentase diskon maksimal 100%." } },
      { status: 400 },
    );
  }

  const { data, error } = await adminCheck.adminClient
    .from("vouchers")
    .upsert(
      {
        code: parsed.data.code,
        description: parsed.data.description,
        discount_type: parsed.data.discount_type,
        discount_value: parsed.data.discount_value,
        applicable_items: parsed.data.applicable_items,
        max_uses: parsed.data.max_uses,
        // Berlaku sampai akhir hari tersebut (23:59:59 WIB).
        expires_at: parsed.data.expires_on
          ? new Date(`${parsed.data.expires_on}T23:59:59+07:00`).toISOString()
          : null,
        is_active: parsed.data.is_active,
      },
      { onConflict: "code" },
    )
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: error?.message ?? "Gagal menyimpan voucher." } },
      { status: 500 },
    );
  }

  // Kartu Pro di halaman utama ikut memakai voucher ini.
  revalidatePath("/");
  return NextResponse.json({ voucher: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const adminCheck = await verifyAdminSession();
  if (!adminCheck.ok) {
    const status = adminCheck.reason === "unauthenticated" ? 401 : 403;
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
      { status },
    );
  }

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = toggleVoucherSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Parameter voucher tidak valid." } },
      { status: 400 },
    );
  }

  const { error } = await adminCheck.adminClient
    .from("vouchers")
    .update({ is_active: parsed.data.is_active })
    .eq("code", parsed.data.code);

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: error.message } },
      { status: 500 },
    );
  }

  revalidatePath("/");
  return NextResponse.json({ updated: true }, { status: 200 });
}
