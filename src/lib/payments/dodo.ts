import "server-only";
import crypto from "node:crypto";

/**
 * Dodo Payments dipanggil lewat REST (tanpa paket npm). Harga memakai produk tetap yang dibuat di dashboard Dodo;
 * ID produk dipetakan lewat env: DODO_PRODUCT_<NEGARA>_<LITE|PRO|PRO_UPGRADE>, contoh DODO_PRODUCT_MY_PRO.
 */
export function isDodoConfigured(): boolean {
  return (process.env.DODO_PAYMENTS_API_KEY ?? "").trim().length > 10;
}

/** Gerbang kartu luar negeri yang dipakai. Bawaan: stripe. Set INTL_GATEWAY=dodo untuk beralih. */
export function intlGateway(): "stripe" | "dodo" {
  return (process.env.INTL_GATEWAY ?? "").trim().toLowerCase() === "dodo" ? "dodo" : "stripe";
}

export function dodoBaseUrl(): string {
  const key = (process.env.DODO_PAYMENTS_API_KEY ?? "").trim();
  const mode = (process.env.DODO_PAYMENTS_ENV ?? "").trim().toLowerCase();
  const test = mode ? mode !== "live" : key.startsWith("dodo_test_");
  return test ? "https://test.dodopayments.com" : "https://live.dodopayments.com";
}

export function dodoProductId(country: string, item: "lite" | "pro", upgrade: boolean): string | null {
  const cc = country.toUpperCase();
  const suffix = item === "lite" ? "LITE" : upgrade ? "PRO_UPGRADE" : "PRO";
  const v = (process.env[`DODO_PRODUCT_${cc}_${suffix}`] ?? "").trim();
  return v || null;
}

export interface DodoSessionInput {
  gatewayRef: string;
  productId: string;
  customerEmail: string;
  customerName?: string;
  returnUrl: string;
  locale?: "en" | "ms" | "ar";
}

export async function createDodoCheckoutSession(
  input: DodoSessionInput,
): Promise<{ id: string; url: string }> {
  const key = (process.env.DODO_PAYMENTS_API_KEY ?? "").trim();
  if (!key) throw new Error("DODO_NOT_CONFIGURED");
  const body: Record<string, unknown> = {
    product_cart: [{ product_id: input.productId, quantity: 1 }],
    return_url: input.returnUrl,
    metadata: { gateway_ref: input.gatewayRef },
    customer: { email: input.customerEmail, name: input.customerName || input.customerEmail.split("@")[0] || "Customer" },
  };
  let res: Response;
  try {
    res = await fetch(`${dodoBaseUrl()}/checkouts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e) {
    console.error("[dodo] koneksi gagal:", e);
    throw new Error(`DODO_NETWORK_ERROR:${e instanceof Error ? e.message.slice(0, 120) : "unknown"}`);
  }
  const json = (await res.json().catch(() => ({}))) as {
    session_id?: string;
    checkout_url?: string;
    message?: string;
    error?: { message?: string } | string;
  };
  if (!res.ok || !json.session_id || !json.checkout_url) {
    const raw = json.message ?? (typeof json.error === "string" ? json.error : json.error?.message) ?? `HTTP ${res.status}`;
    console.error("[dodo] gagal membuat sesi:", res.status, raw);
    throw new Error(`DODO_API_ERROR:${String(raw).slice(0, 160)}`);
  }
  return { id: json.session_id, url: json.checkout_url };
}

/**
 * Verifikasi Standard Webhooks: HMAC-SHA256 dari `${id}.${timestamp}.${body}`, kunci = base64 dari secret
 * (setelah awalan whsec_ dibuang). Header signature berisi satu atau lebih "v1,<base64>" dipisah spasi.
 */
export function verifyDodoSignature(
  rawBody: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string,
  toleranceSeconds = 300,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature || !secret) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > toleranceSeconds) return false;
  const keyB64 = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = Buffer.from(keyB64, "base64");
  const expected = crypto.createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest();
  return signature.split(" ").some((part) => {
    const [ver, sig] = part.split(",", 2);
    if (ver !== "v1" || !sig) return false;
    const sb = Buffer.from(sig, "base64");
    return sb.length === expected.length && crypto.timingSafeEqual(sb, expected);
  });
}
