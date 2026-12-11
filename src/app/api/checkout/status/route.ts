import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

/**
 * Endpoint baca status invoice (READ-ONLY).
 * Halaman /checkout/finish dilarang keras mengaktifkan undangan; hanya membaca status di sini.
 */
export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
      { status: 503 },
    );
  }

  const ref = new URL(request.url).searchParams.get("ref")?.trim();
  if (!ref) {
    return NextResponse.json(
      { error: { code: "MISSING_REF", message: "Parameter ref wajib diisi." } },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }

  const { data: tx } = await supabase
    .from("transactions")
    .select("id, gateway_ref, item_type, invitation_id, gross_amount, status, paid_at, gateway_provider, addons_json")
    .eq("gateway_ref", ref)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!tx) {
    return NextResponse.json(
      { error: { code: "TRANSACTION_NOT_FOUND", message: "Transaksi tidak ditemukan." } },
      { status: 404 },
    );
  }

  const addons = (tx.addons_json ?? {}) as Record<string, unknown>;
  const { addons_json: _omit, ...rest } = tx;
  void _omit;
  return NextResponse.json(
    { transaction: { ...rest, currency: typeof addons.currency === "string" ? addons.currency.toUpperCase() : "IDR" } },
    { status: 200 },
  );
}
