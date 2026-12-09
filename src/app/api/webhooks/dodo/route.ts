import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getClientIp } from "@/lib/http/clientIp";
import { hitRateLimit } from "@/lib/http/rateLimit";
import { verifyDodoSignature } from "@/lib/payments/dodo";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import type { Json } from "@/types/database";

interface DodoEvent {
  type?: string;
  data?: {
    payment_id?: string;
    status?: string;
    total_amount?: number;
    currency?: string;
    metadata?: Record<string, string> | null;
  };
}

/**
 * Webhook Dodo Payments. payment.succeeded -> undangan aktif (idempoten);
 * payment.failed / payment.cancelled -> transaksi ditandai gagal.
 * Harga ditetapkan oleh produk di dashboard Dodo, jadi yang dicocokkan: referensi, gerbang, dan mata uang.
 */
export async function POST(request: Request) {
  const secret = (process.env.DODO_PAYMENTS_WEBHOOK_KEY ?? "").trim();
  if (!secret || !isSupabaseConfigured()) {
    return NextResponse.json({ error: { code: "WEBHOOK_DISABLED" } }, { status: 404 });
  }
  const ipHash = crypto.createHash("sha256").update(`vowli-dodo:${getClientIp(request)}`).digest("hex");
  if (!(await hitRateLimit(`webhook-dodo:${ipHash}`, 240, 60))) {
    return NextResponse.json({ error: { code: "RATE_LIMITED" } }, { status: 429 });
  }
  const raw = await request.text();
  if (raw.length > 512 * 1024) return NextResponse.json({ error: { code: "TOO_LARGE" } }, { status: 413 });

  const admin = createSupabaseAdminClient();
  const log = async (ref: string | null, valid: boolean, status: string | null, outcome: string, payload: Json) => {
    await admin.from("payment_webhook_logs").insert({
      gateway_provider: "dodo",
      gateway_ref: ref,
      signature_valid: valid,
      event_status: status,
      outcome,
      raw_payload: payload,
    });
  };

  const ok = verifyDodoSignature(
    raw,
    {
      id: request.headers.get("webhook-id"),
      timestamp: request.headers.get("webhook-timestamp"),
      signature: request.headers.get("webhook-signature"),
    },
    secret,
  );
  if (!ok) {
    await log(null, false, null, "invalid_signature", { truncated: true });
    return NextResponse.json({ error: { code: "INVALID_SIGNATURE" } }, { status: 400 });
  }

  let event: DodoEvent;
  try {
    event = JSON.parse(raw) as DodoEvent;
  } catch {
    return NextResponse.json({ error: { code: "INVALID_JSON" } }, { status: 400 });
  }
  const type = event.type ?? "";
  const d = event.data ?? {};
  const ref = d.metadata?.gateway_ref ?? null;
  const summary: Json = {
    payment_id: d.payment_id ?? null,
    status: d.status ?? null,
    total_amount: d.total_amount ?? null,
    currency: d.currency ?? null,
  };
  if (!ref) {
    await log(null, true, type, "ignored_no_reference", summary);
    return NextResponse.json({ received: true });
  }

  if (type === "payment.succeeded") {
    const { data: tx } = await admin
      .from("transactions")
      .select("gross_amount, gateway_provider")
      .eq("gateway_ref", ref)
      .maybeSingle();
    if (!tx || tx.gateway_provider !== "dodo") {
      await log(ref, true, type, "unknown_reference", summary);
      return NextResponse.json({ received: true });
    }
    // Harga ditetapkan produk di dashboard Dodo. Selisih nominal hanya dicatat (pajak/kurs bisa membuatnya
    // berbeda secara sah), supaya salah harga produk terlihat di log webhook admin.
    const summaryObj = summary as Record<string, Json>;
    summaryObj.expected_amount = tx.gross_amount;
    summaryObj.amount_matches = d.total_amount == null ? null : d.total_amount === tx.gross_amount;
    const { data, error } = await admin.rpc("process_paid_transaction", {
      p_gateway_ref: ref,
      p_gross_amount: tx.gross_amount,
    });
    if (error) {
      await log(ref, true, type, `failed:${error.message.slice(0, 60)}`, summary);
      return NextResponse.json({ error: { code: "PROCESSING_FAILED" } }, { status: 500 });
    }
    const outcome =
      typeof data === "object" && data !== null && !Array.isArray(data)
        ? String((data as Record<string, unknown>).outcome ?? "processed")
        : "processed";
    await log(ref, true, type, outcome, summary);
    return NextResponse.json({ received: true });
  }

  if (type === "payment.failed" || type === "payment.cancelled") {
    await admin
      .from("transactions")
      .update({ status: "failed" })
      .eq("gateway_ref", ref)
      .eq("gateway_provider", "dodo")
      .eq("status", "pending");
    await log(ref, true, type, "marked_unpaid", summary);
    return NextResponse.json({ received: true });
  }

  await log(ref, true, type, "ignored_event", summary);
  return NextResponse.json({ received: true });
}
