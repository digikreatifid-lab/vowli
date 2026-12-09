import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getClientIp } from "@/lib/http/clientIp";
import { hitRateLimit } from "@/lib/http/rateLimit";
import { verifyStripeSignature } from "@/lib/payments/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import type { Json } from "@/types/database";

interface StripeSessionObject {
  id?: string;
  client_reference_id?: string | null;
  payment_status?: string;
  amount_total?: number | null;
  currency?: string | null;
}
interface StripeEvent {
  id?: string;
  type?: string;
  data?: { object?: StripeSessionObject };
}

/**
 * Webhook Stripe (Checkout). Event yang diproses:
 * checkout.session.completed / async_payment_succeeded -> undangan aktif (idempoten),
 * checkout.session.expired / async_payment_failed -> transaksi ditandai kedaluwarsa/gagal.
 */
export async function POST(request: Request) {
  const secret = (process.env.STRIPE_WEBHOOK_SECRET ?? "").trim();
  if (!secret || !isSupabaseConfigured()) {
    return NextResponse.json({ error: { code: "WEBHOOK_DISABLED" } }, { status: 404 });
  }

  const ipHash = crypto.createHash("sha256").update(`vowli-stripe:${getClientIp(request)}`).digest("hex");
  if (!(await hitRateLimit(`webhook-stripe:${ipHash}`, 240, 60))) {
    return NextResponse.json({ error: { code: "RATE_LIMITED" } }, { status: 429 });
  }

  const raw = await request.text();
  if (raw.length > 512 * 1024) return NextResponse.json({ error: { code: "TOO_LARGE" } }, { status: 413 });

  const admin = createSupabaseAdminClient();
  const log = async (ref: string | null, valid: boolean, status: string | null, outcome: string, payload: Json) => {
    await admin.from("payment_webhook_logs").insert({
      gateway_provider: "stripe",
      gateway_ref: ref,
      signature_valid: valid,
      event_status: status,
      outcome,
      raw_payload: payload,
    });
  };

  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), secret)) {
    await log(null, false, null, "invalid_signature", { truncated: true });
    return NextResponse.json({ error: { code: "INVALID_SIGNATURE" } }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(raw) as StripeEvent;
  } catch {
    return NextResponse.json({ error: { code: "INVALID_JSON" } }, { status: 400 });
  }

  const type = event.type ?? "";
  const obj = event.data?.object ?? {};
  const ref = obj.client_reference_id ?? null;
  const summary: Json = {
    event_id: event.id ?? null,
    session_id: obj.id ?? null,
    payment_status: obj.payment_status ?? null,
    amount_total: obj.amount_total ?? null,
    currency: obj.currency ?? null,
  };

  if (!ref) {
    await log(null, true, type, "ignored_no_reference", summary);
    return NextResponse.json({ received: true });
  }

  if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
    if (obj.payment_status !== "paid") {
      await log(ref, true, type, "awaiting_payment", summary);
      return NextResponse.json({ received: true });
    }
    const { data: tx } = await admin
      .from("transactions")
      .select("gross_amount, addons_json, gateway_provider")
      .eq("gateway_ref", ref)
      .maybeSingle();
    const addons = (tx?.addons_json ?? {}) as Record<string, unknown>;
    if (
      !tx ||
      tx.gateway_provider !== "stripe" ||
      tx.gross_amount !== obj.amount_total ||
      String(addons.currency ?? "").toLowerCase() !== String(obj.currency ?? "").toLowerCase()
    ) {
      await log(ref, true, type, "amount_or_currency_mismatch", summary);
      return NextResponse.json({ received: true });
    }
    const { data, error } = await admin.rpc("process_paid_transaction", {
      p_gateway_ref: ref,
      p_gross_amount: tx.gross_amount,
    });
    if (error) {
      await log(ref, true, type, `failed:${error.message.slice(0, 60)}`, summary);
      // 500 supaya Stripe mencoba lagi pada kegagalan sementara.
      return NextResponse.json({ error: { code: "PROCESSING_FAILED" } }, { status: 500 });
    }
    const outcome =
      typeof data === "object" && data !== null && !Array.isArray(data)
        ? String((data as Record<string, unknown>).outcome ?? "processed")
        : "processed";
    await log(ref, true, type, outcome, summary);
    return NextResponse.json({ received: true });
  }

  if (type === "checkout.session.expired" || type === "checkout.session.async_payment_failed") {
    await admin
      .from("transactions")
      .update({ status: type === "checkout.session.expired" ? "expired" : "failed" })
      .eq("gateway_ref", ref)
      .eq("gateway_provider", "stripe")
      .eq("status", "pending");
    await log(ref, true, type, "marked_unpaid", summary);
    return NextResponse.json({ received: true });
  }

  await log(ref, true, type, "ignored_event", summary);
  return NextResponse.json({ received: true });
}
