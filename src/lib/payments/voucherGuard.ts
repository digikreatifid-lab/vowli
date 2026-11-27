import "server-only";
import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/http/clientIp";
import { hitRateLimits } from "@/lib/http/rateLimit";

/**
 * Batas percobaan kode voucher, supaya kode promo tidak bisa ditebak berulang-ulang.
 * Dihitung per akun dan per IP. Pengguna normal hanya mengetik 1–3 kode.
 */
export const VOUCHER_ATTEMPT_LIMITS = {
  perUser10Min: 10,
  perUserDay: 30,
  perIp10Min: 20,
} as const;

export async function guardVoucherAttempt(
  request: Request,
  userId: string,
): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const result = await hitRateLimits([
    { key: `voucher:u:${userId}:10m`, max: VOUCHER_ATTEMPT_LIMITS.perUser10Min, windowSeconds: 600 },
    { key: `voucher:ip:${ip}:10m`, max: VOUCHER_ATTEMPT_LIMITS.perIp10Min, windowSeconds: 600 },
    { key: `voucher:u:${userId}:1d`, max: VOUCHER_ATTEMPT_LIMITS.perUserDay, windowSeconds: 86_400 },
  ]);
  if (result.ok) return null;
  return NextResponse.json(
    {
      error: {
        code: "VOUCHER_RATE_LIMITED",
        message:
          result.retryAfterSeconds >= 86_400
            ? "Terlalu banyak percobaan kode promo hari ini. Coba lagi besok."
            : "Terlalu banyak percobaan kode promo. Tunggu 10 menit lalu coba lagi.",
      },
    },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}
