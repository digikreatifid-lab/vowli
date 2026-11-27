import "server-only";
import type { CheckoutLineItem } from "@/lib/payments/pricing";
import { isManualPaymentMode } from "@/lib/payments/mode";
import type { PaymentMethodCode } from "@/types/invitation";

export interface CreateGatewayInvoiceInput {
  gatewayRef: string;
  grossAmount: number;
  paymentMethod: PaymentMethodCode;
  customerName: string;
  customerEmail: string;
  itemDetails: CheckoutLineItem[];
  appBaseUrl: string;
}

export interface CreatedGatewayInvoice {
  provider: "midtrans" | "mock" | "manual";
  snapToken: string | null;
  paymentUrl: string;
}

export function isMockPaymentAllowed(): boolean {
  return (
    process.env.PAYMENT_PROVIDER === "mock" &&
    process.env.PAYMENT_ALLOW_MOCK === "true" &&
    process.env.PAYMENT_IS_PRODUCTION !== "true"
  );
}

export function getActivePaymentServerKey(): string {
  if (isMockPaymentAllowed()) {
    return process.env.PAYMENT_SERVER_KEY || "vowli-dev-mock-server-key-secret";
  }
  return process.env.PAYMENT_SERVER_KEY || "";
}

/**
 * Membuat sesi invoice QRIS (default) atau Virtual Account (sekunder)
 * pada Midtrans Snap API (atau simulator lokal bertanda tangan saat PAYMENT_PROVIDER=mock).
 */
export async function createPaymentGatewayInvoice(
  input: CreateGatewayInvoiceInput,
): Promise<CreatedGatewayInvoice> {
  const baseUrl = input.appBaseUrl.replace(/\/+$/, "");

  // Mode sementara tanpa payment gateway: QRIS statis + konfirmasi WhatsApp.
  if (isManualPaymentMode()) {
    return {
      provider: "manual",
      snapToken: null,
      paymentUrl: `${baseUrl}/checkout/manual/${encodeURIComponent(input.gatewayRef)}`,
    };
  }

  if (isMockPaymentAllowed()) {
    return {
      provider: "mock",
      snapToken: `mock-snap-${input.gatewayRef}`,
      paymentUrl: `${baseUrl}/checkout/mock/${encodeURIComponent(input.gatewayRef)}`,
    };
  }

  const serverKey = process.env.PAYMENT_SERVER_KEY;
  if (!serverKey || serverKey === "your-midtrans-server-key") {
    throw new Error("PAYMENT_GATEWAY_NOT_CONFIGURED");
  }

  const isProd = process.env.PAYMENT_IS_PRODUCTION === "true";
  const snapEndpoint = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const enabledPayments =
    input.paymentMethod === "qris"
      ? ["other_qris", "gopay"]
      : ["bca_va", "bni_va", "bri_va", "echannel", "permata_va"];

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  const response = await fetch(snapEndpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: input.gatewayRef,
        gross_amount: input.grossAmount,
      },
      item_details: input.itemDetails,
      customer_details: {
        first_name: input.customerName.slice(0, 50) || "Pengguna Vowli",
        email: input.customerEmail,
      },
      enabled_payments: enabledPayments,
      expiry: {
        unit: "minutes",
        duration: 60,
      },
      callbacks: {
        finish: `${baseUrl}/checkout/finish?ref=${encodeURIComponent(input.gatewayRef)}`,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`MIDTRANS_SNAP_ERROR: ${response.status} ${errText.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    token?: string;
    redirect_url?: string;
  };

  if (!data.redirect_url) {
    throw new Error("MIDTRANS_MISSING_REDIRECT_URL");
  }

  return {
    provider: "midtrans",
    snapToken: data.token ?? null,
    paymentUrl: data.redirect_url,
  };
}
