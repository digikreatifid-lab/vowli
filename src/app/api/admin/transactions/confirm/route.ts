import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";

const confirmSchema = z.object({
  gateway_ref: z.string().trim().min(6).max(120),
  // Nominal yang benar-benar terlihat di mutasi bank / e-wallet, diketik ulang oleh admin.
  received_amount: z.number().int().positive().max(100_000_000),
});

/**
 * Konfirmasi pembayaran manual (QRIS statis + bukti via WhatsApp) oleh pemilik platform.
 * Memakai RPC pelunasan yang sama dengan webhook, jadi aktivasi undangan/kuota tetap idempoten.
 */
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
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Kode pesanan atau nominal yang diterima tidak valid.",
        },
      },
      { status: 400 },
    );
  }

  const db = adminCheck.adminClient;
  const { data: tx } = await db
    .from("transactions")
    .select("gateway_ref, gross_amount, status")
    .eq("gateway_ref", parsed.data.gateway_ref)
    .maybeSingle();

  if (!tx) {
    return NextResponse.json(
      { error: { code: "TRANSACTION_NOT_FOUND", message: "Transaksi tidak ditemukan." } },
      { status: 404 },
    );
  }

  if (tx.status !== "pending" && tx.status !== "expired" && tx.status !== "paid") {
    return NextResponse.json(
      {
        error: {
          code: "TRANSACTION_CLOSED",
          message: `Transaksi berstatus ${tx.status} tidak bisa ditandai lunas.`,
        },
      },
      { status: 409 },
    );
  }

  if (tx.status === "paid") {
    return NextResponse.json({ confirmed: true, outcome: "already_paid" }, { status: 200 });
  }

  // Pengaman: nominal yang diketik admin harus PERSIS sama dengan tagihan (termasuk kode unik).
  // Ini memaksa pencocokan dengan mutasi bank, dan mencegah salah klik pada pesanan lain.
  if (parsed.data.received_amount !== tx.gross_amount) {
    await db.from("payment_webhook_logs").insert({
      gateway_provider: "manual",
      gateway_ref: tx.gateway_ref,
      signature_valid: false,
      event_status: "manual_amount_mismatch",
      outcome: `rejected: typed ${parsed.data.received_amount}, expected ${tx.gross_amount} (by admin ${adminCheck.userId})`,
      raw_payload: {
        confirmed_by: adminCheck.userId,
        received_amount: parsed.data.received_amount,
        expected_amount: tx.gross_amount,
      },
    });
    return NextResponse.json(
      {
        error: {
          code: "AMOUNT_MISMATCH",
          message: `Nominal yang Anda ketik (Rp${parsed.data.received_amount.toLocaleString("id-ID")}) tidak sama dengan tagihan (Rp${tx.gross_amount.toLocaleString("id-ID")}). Cek lagi mutasi rekening sebelum menandai lunas.`,
        },
      },
      { status: 422 },
    );
  }

  const { data, error } = await db.rpc("process_paid_transaction", {
    p_gateway_ref: tx.gateway_ref,
    p_gross_amount: tx.gross_amount,
  });

  const rec =
    typeof data === "object" && data !== null && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : {};
  const outcome = error ? `failed:${error.message}` : String(rec.outcome ?? "processed");

  await db.from("payment_webhook_logs").insert({
    gateway_provider: "manual",
    gateway_ref: tx.gateway_ref,
    signature_valid: true,
    event_status: "manual_confirmed",
    outcome: `${outcome} (by admin ${adminCheck.userId})`,
    raw_payload: {
      confirmed_by: adminCheck.userId,
      previous_status: tx.status,
      received_amount: parsed.data.received_amount,
    },
  });

  if (error) {
    return NextResponse.json(
      { error: { code: "CONFIRM_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ confirmed: true, outcome }, { status: 200 });
}
