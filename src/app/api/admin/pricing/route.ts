import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { pricingSettingsSchema } from "@/lib/payments/priceTable";
import { invalidatePricingCache } from "@/lib/payments/pricingSettings";

/** Owner menyimpan harga baru dari /admin → tab "Harga". */
export async function PUT(request: Request) {
  const adminCheck = await verifyAdminSession();
  if (!adminCheck.ok) {
    const status = adminCheck.reason === "unauthenticated" ? 401 : 403;
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
      { status },
    );
  }

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = pricingSettingsSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Format harga belum valid.";
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: msg } }, { status: 400 });
  }

  const value = { ...parsed.data.prices, featured_voucher_code: parsed.data.featured_voucher_code };

  const { error } = await adminCheck.adminClient
    .from("app_settings")
    .upsert({ key: "pricing", value, updated_at: new Date().toISOString() }, { onConflict: "key" });

  if (error) {
    const hint = /does not exist|schema cache/i.test(error.message)
      ? `Tabel app_settings belum ada. Jalankan file SQL harga di Supabase dulu. (${error.message})`
      : `Gagal menyimpan harga: ${error.message}`;
    return NextResponse.json({ error: { code: "DB_ERROR", message: hint } }, { status: 500 });
  }

  invalidatePricingCache();
  revalidatePath("/");

  return NextResponse.json({ saved: true, settings: value }, { status: 200 });
}
