import "server-only";
import { z } from "zod";
import { verifyMidtransWebhookSignature } from "@/lib/payments/signature";
import type { Json } from "@/types/database";

const midtransNotificationSchema = z.object({
  order_id: z.string().min(3).max(120),
  status_code: z.string().min(3).max(10),
  gross_amount: z.union([z.string(), z.number()]).transform((v) => String(v)),
  signature_key: z.string().min(32),
  transaction_status: z.string().min(2),
  fraud_status: z.string().optional(),
});

export interface WebhookDependencies {
  serverKey: string;
  processPaidRpc: (
    gatewayRef: string,
    grossAmount: number,
  ) => Promise<{ outcome: string; errorCode?: string }>;
  markUnpaidStatus: (gatewayRef: string, status: "expired" | "failed") => Promise<void>;
  writeWebhookLog: (entry: {
    gatewayRef: string | null;
    signatureValid: boolean;
    eventStatus: string | null;
    outcome: string;
    rawPayload: Json;
  }) => Promise<void>;
}

/**
 * Orkestrator murni pemrosesan webhook pembayaran:
 * 1. Verifikasi cryptographic signature (timingSafeEqual) SEBELUM menyentuh state transaksi.
 * 2. Menjalankan pelunasan idempoten via RPC `process_paid_transaction` (FOR UPDATE).
 * 3. Mencatat seluruh jejak audit ke `payment_webhook_logs`.
 */
/**
 * Payload yang belum terverifikasi tidak disimpan utuh (bisa dipakai membanjiri database);
 * cukup ringkasan kecil untuk penelusuran.
 */
function summarizeUntrustedPayload(rawBody: unknown): Json {
  if (typeof rawBody !== "object" || rawBody === null || Array.isArray(rawBody)) return {};
  const rec = rawBody as Record<string, unknown>;
  const pick = (k: string): string | null =>
    typeof rec[k] === "string" ? (rec[k] as string).slice(0, 80) : null;
  return {
    order_id: pick("order_id"),
    transaction_status: pick("transaction_status"),
    status_code: pick("status_code"),
    gross_amount: pick("gross_amount"),
    truncated: true,
  };
}

export async function handlePaymentWebhookPayload(
  rawBody: unknown,
  deps: WebhookDependencies,
): Promise<{ httpStatus: number; body: Record<string, unknown> }> {
  const safeRawPayload: Json =
    typeof rawBody === "object" && rawBody !== null ? (rawBody as Json) : {};

  const parsed = midtransNotificationSchema.safeParse(rawBody);
  if (!parsed.success) {
    await deps.writeWebhookLog({
      gatewayRef: null,
      signatureValid: false,
      eventStatus: null,
      outcome: "malformed_payload",
      rawPayload: summarizeUntrustedPayload(rawBody),
    });
    return {
      httpStatus: 400,
      body: { error: { code: "INVALID_PAYLOAD", message: "Format webhook tidak valid." } },
    };
  }

  const notif = parsed.data;
  const isSignatureValid = verifyMidtransWebhookSignature({
    orderId: notif.order_id,
    statusCode: notif.status_code,
    grossAmount: notif.gross_amount,
    signatureKey: notif.signature_key,
    serverKey: deps.serverKey,
  });

  if (!isSignatureValid) {
    await deps.writeWebhookLog({
      gatewayRef: notif.order_id,
      signatureValid: false,
      eventStatus: notif.transaction_status,
      outcome: "invalid_signature",
      rawPayload: summarizeUntrustedPayload(rawBody),
    });
    return {
      httpStatus: 401,
      body: { error: { code: "INVALID_SIGNATURE", message: "Tanda tangan webhook tidak sah." } },
    };
  }

  const grossAmountInt = Math.round(Number(notif.gross_amount));
  if (!Number.isFinite(grossAmountInt) || grossAmountInt <= 0) {
    await deps.writeWebhookLog({
      gatewayRef: notif.order_id,
      signatureValid: true,
      eventStatus: notif.transaction_status,
      outcome: "invalid_gross_amount",
      rawPayload: safeRawPayload,
    });
    return {
      httpStatus: 400,
      body: { error: { code: "INVALID_AMOUNT", message: "Nominal transaksi tidak valid." } },
    };
  }

  const isPaidSettlement =
    notif.transaction_status === "settlement" ||
    (notif.transaction_status === "capture" &&
      (!notif.fraud_status || notif.fraud_status === "accept"));

  if (isPaidSettlement) {
    const rpcResult = await deps.processPaidRpc(notif.order_id, grossAmountInt);
    await deps.writeWebhookLog({
      gatewayRef: notif.order_id,
      signatureValid: true,
      eventStatus: notif.transaction_status,
      outcome: rpcResult.errorCode ?? rpcResult.outcome,
      rawPayload: safeRawPayload,
    });

    if (rpcResult.errorCode === "DB_TRANSIENT_ERROR") {
      return {
        httpStatus: 500,
        body: { error: { code: "DB_ERROR", message: "Gangguan sementara basis data." } },
      };
    }

    return {
      httpStatus: 200,
      body: {
        received: true,
        outcome: rpcResult.errorCode ?? rpcResult.outcome,
      },
    };
  }

  if (notif.transaction_status === "expire") {
    await deps.markUnpaidStatus(notif.order_id, "expired");
    await deps.writeWebhookLog({
      gatewayRef: notif.order_id,
      signatureValid: true,
      eventStatus: notif.transaction_status,
      outcome: "marked_expired",
      rawPayload: safeRawPayload,
    });
    return { httpStatus: 200, body: { received: true, outcome: "marked_expired" } };
  }

  if (["cancel", "deny", "failure"].includes(notif.transaction_status)) {
    await deps.markUnpaidStatus(notif.order_id, "failed");
    await deps.writeWebhookLog({
      gatewayRef: notif.order_id,
      signatureValid: true,
      eventStatus: notif.transaction_status,
      outcome: "marked_failed",
      rawPayload: safeRawPayload,
    });
    return { httpStatus: 200, body: { received: true, outcome: "marked_failed" } };
  }

  await deps.writeWebhookLog({
    gatewayRef: notif.order_id,
    signatureValid: true,
    eventStatus: notif.transaction_status,
    outcome: "ignored_intermediate_status",
    rawPayload: safeRawPayload,
  });

  return { httpStatus: 200, body: { received: true, outcome: "ignored" } };
}
