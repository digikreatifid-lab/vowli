import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getClientIp } from "@/lib/http/clientIp";
import { hitRateLimit } from "@/lib/http/rateLimit";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { getActivePaymentServerKey } from "@/lib/payments/gateway";
import { handlePaymentWebhookPayload } from "@/lib/payments/webhookProcessor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Basis data belum aktif." } },
      { status: 503 },
    );
  }

  // Tanpa server key gateway (mode QRIS manual) webhook tidak dipakai sama sekali:
  // tolak tanpa menulis apa pun ke database agar tidak bisa dipakai membanjiri log.
  const serverKey = getActivePaymentServerKey();
  if (!serverKey) {
    return NextResponse.json(
      { error: { code: "WEBHOOK_DISABLED", message: "Webhook pembayaran tidak aktif." } },
      { status: 404 },
    );
  }

  const ipHash = crypto
    .createHash("sha256")
    .update(`vowli-webhook:${getClientIp(request)}`)
    .digest("hex");
  if (!(await hitRateLimit(`webhook:${ipHash}`, 120, 60))) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan." } },
      { status: 429 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload bukan JSON valid." } },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();

  const result = await handlePaymentWebhookPayload(rawBody, {
    serverKey,
    async processPaidRpc(gatewayRef, grossAmount) {
      const { data, error } = await admin.rpc("process_paid_transaction", {
        p_gateway_ref: gatewayRef,
        p_gross_amount: grossAmount,
      });

      if (error) {
        const msg = error.message || "";
        if (msg.includes("TRANSACTION_NOT_FOUND")) {
          return { outcome: "failed", errorCode: "TRANSACTION_NOT_FOUND" };
        }
        if (msg.includes("AMOUNT_MISMATCH")) {
          return { outcome: "failed", errorCode: "AMOUNT_MISMATCH" };
        }
        return { outcome: "failed", errorCode: "DB_TRANSIENT_ERROR" };
      }

      const rec =
        typeof data === "object" && data !== null && !Array.isArray(data)
          ? (data as Record<string, unknown>)
          : {};
      return {
        outcome: String(rec.outcome ?? "processed"),
      };
    },
    async markUnpaidStatus(gatewayRef, nextStatus) {
      await admin
        .from("transactions")
        .update({ status: nextStatus })
        .eq("gateway_ref", gatewayRef)
        .eq("status", "pending");
    },
    async writeWebhookLog(entry) {
      await admin.from("payment_webhook_logs").insert({
        gateway_provider: "midtrans",
        gateway_ref: entry.gatewayRef,
        signature_valid: entry.signatureValid,
        event_status: entry.eventStatus,
        outcome: entry.outcome,
        raw_payload: entry.rawPayload,
      });
    },
  });

  return NextResponse.json(result.body, { status: result.httpStatus });
}
