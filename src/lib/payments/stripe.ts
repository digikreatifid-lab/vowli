import "server-only";
import crypto from "node:crypto";

/** Stripe dipanggil lewat REST (tanpa paket npm) supaya tidak menambah dependensi di server cPanel. */
export function isStripeConfigured(): boolean {
  const k = (process.env.STRIPE_SECRET_KEY ?? "").trim();
  return k.startsWith("sk_") || k.startsWith("rk_");
}

export interface StripeSessionInput {
  gatewayRef: string;
  currency: string;
  amountMinor: number;
  productName: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
  locale?: "en" | "ms" | "ar";
}

/**
 * Metode bayar lokal. Hanya dikirim bila STRIPE_LOCAL_METHODS=on (metode harus sudah diaktifkan di
 * Stripe Dashboard > Settings > Payment methods). Bila mati, Stripe memakai metode otomatis dari dashboard.
 */
export function stripeLocalMethods(currency: string): string[] | null {
  if ((process.env.STRIPE_LOCAL_METHODS ?? "").toLowerCase() !== "on") return null;
  switch (currency.toLowerCase()) {
    case "myr":
      return ["card", "fpx", "grabpay"];
    case "sgd":
      return ["card", "paynow", "grabpay"];
    default:
      return ["card"];
  }
}

export async function createStripeCheckoutSession(
  input: StripeSessionInput,
): Promise<{ id: string; url: string; expiresAt: number }> {
  const secret = (process.env.STRIPE_SECRET_KEY ?? "").trim();
  if (!secret) throw new Error("STRIPE_NOT_CONFIGURED");

  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("client_reference_id", input.gatewayRef);
  form.set("customer_email", input.customerEmail);
  form.set("success_url", input.successUrl);
  form.set("cancel_url", input.cancelUrl);
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", input.currency);
  form.set("line_items[0][price_data][unit_amount]", String(input.amountMinor));
  form.set("line_items[0][price_data][product_data][name]", input.productName);
  // Barang digital. Kode pajak dan perilaku pajak diperlukan bila Stripe Tax aktif di akun;
  // harga yang ditampilkan di Vowli adalah harga akhir (inclusive).
  form.set("line_items[0][price_data][product_data][tax_code]", "txcd_10000000");
  form.set("line_items[0][price_data][tax_behavior]", "inclusive");
  form.set("metadata[gateway_ref]", input.gatewayRef);
  form.set("payment_intent_data[metadata][gateway_ref]", input.gatewayRef);
  if (input.locale) form.set("locale", input.locale);
  stripeLocalMethods(input.currency)?.forEach((m, i) => form.set(`payment_method_types[${i}]`, m));

  let res: Response;
  try {
    res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": input.gatewayRef,
    },
    body: form.toString(),
  });
  } catch (e) {
    console.error("[stripe] koneksi ke api.stripe.com gagal:", e);
    throw new Error(`STRIPE_NETWORK_ERROR:${e instanceof Error ? e.message.slice(0, 120) : "unknown"}`);
  }
  const json = (await res.json().catch(() => ({}))) as {
    id?: string;
    url?: string;
    expires_at?: number;
    error?: { message?: string };
  };
  if (!res.ok || !json.id || !json.url) {
    const msg = `${json.error?.message ?? `HTTP ${res.status}`}`.slice(0, 160);
    console.error("[stripe] gagal membuat sesi:", res.status, msg);
    throw new Error(`STRIPE_API_ERROR:${msg}`);
  }
  return { id: json.id, url: json.url, expiresAt: json.expires_at ?? 0 };
}

/**
 * Verifikasi header Stripe-Signature: HMAC-SHA256 dari `${t}.${rawBody}` dengan whsec_...
 * Menolak timestamp lebih dari `toleranceSeconds` (anti replay).
 */
export function verifyStripeSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  toleranceSeconds = 300,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!header || !secret) return false;
  let t = "";
  const v1: string[] = [];
  for (const part of header.split(",")) {
    const [k, v] = part.split("=", 2);
    if (k === "t" && v) t = v;
    if (k === "v1" && v) v1.push(v);
  }
  const ts = Number(t);
  if (!Number.isFinite(ts) || v1.length === 0) return false;
  if (Math.abs(nowSeconds - ts) > toleranceSeconds) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const eb = Buffer.from(expected, "utf8");
  return v1.some((sig) => {
    const sb = Buffer.from(sig, "utf8");
    return sb.length === eb.length && crypto.timingSafeEqual(sb, eb);
  });
}
