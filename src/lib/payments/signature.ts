import "server-only";
import crypto from "node:crypto";

/**
 * Menghitung signature SHA-512 standar notifikasi webhook Midtrans:
 * SHA512(order_id + status_code + gross_amount + serverKey)
 */
export function computeMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}): string {
  const payload = `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`;
  return crypto.createHash("sha512").update(payload, "utf8").digest("hex");
}

/**
 * Verifikasi cryptographic signature webhook secara constant-time (timingSafeEqual)
 * untuk mencegah serangan timing side-channel dan pemalsuan pelunasan.
 */
export function verifyMidtransWebhookSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
  serverKey: string;
}): boolean {
  if (!params.serverKey || !params.signatureKey) {
    return false;
  }

  const expectedHex = computeMidtransSignature({
    orderId: params.orderId,
    statusCode: params.statusCode,
    grossAmount: params.grossAmount,
    serverKey: params.serverKey,
  });

  const receivedHex = params.signatureKey.trim().toLowerCase();
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const receivedBuf = Buffer.from(receivedHex, "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Menghasilkan nomor referensi unik transaksi (`VWL-YYYYMMDD-<12 hex>`).
 */
export function generateGatewayReference(now = new Date()): string {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
  const randHex = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `VWL-${datePart}-${randHex}`;
}
