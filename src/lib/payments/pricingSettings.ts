import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import type { FeaturedVoucher } from "@/lib/promo/autoVoucher";
import {
  DEFAULT_PRICE_TABLE,
  normalizePricingSettings,
  type FeaturedPromo,
  type PricingSettings,
} from "@/lib/payments/priceTable";

const CACHE_TTL_MS = 30_000;
let cached: { at: number; value: PricingSettings } | null = null;

const FALLBACK: PricingSettings = { prices: DEFAULT_PRICE_TABLE, featuredVoucherCode: null };

/**
 * Harga aktif dari tabel app_settings (key 'pricing'), di-cache 30 detik per proses.
 * Bila Supabase belum diatur atau gagal dibaca, harga bawaan dipakai.
 */
export async function getPricingSettings(): Promise<PricingSettings> {
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return FALLBACK;

  try {
    const db = createSupabaseAdminClient();
    const { data, error } = await db
      .from("app_settings")
      .select("value")
      .eq("key", "pricing")
      .maybeSingle();

    if (error) return cached?.value ?? FALLBACK;

    const value = normalizePricingSettings(data?.value ?? null);
    cached = { at: Date.now(), value };
    return value;
  } catch {
    return cached?.value ?? FALLBACK;
  }
}

/** Dipanggil setelah owner menyimpan harga baru. */
export function invalidatePricingCache(): void {
  cached = null;
}

/** Voucher pilihan owner (admin → Harga), hanya bila masih aktif, belum kedaluwarsa, dan kuota belum habis. */
async function readFeaturedVoucherRow(settings: PricingSettings) {
  const code = settings.featuredVoucherCode;
  if (!code || !isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;

  try {
    const db = createSupabaseAdminClient();
    const { data: v } = await db
      .from("vouchers")
      .select("code, discount_type, discount_value, applicable_items, max_uses, used_count, is_active, expires_at")
      .eq("code", code)
      .maybeSingle();

    if (!v || !v.is_active) return null;
    if (v.expires_at && new Date(v.expires_at).getTime() <= Date.now()) return null;
    if (v.max_uses !== null && v.used_count >= v.max_uses) return null;
    return v;
  } catch {
    return null;
  }
}

/** Promo pilihan owner untuk diisikan otomatis di kolom voucher builder & portal WO. */
export async function getFeaturedVoucher(settings: PricingSettings): Promise<FeaturedVoucher | null> {
  const v = await readFeaturedVoucherRow(settings);
  return v ? { code: v.code, items: v.applicable_items } : null;
}

/** Promo yang ditampilkan di kartu Pro halaman utama. Hanya muncul bila berlaku untuk paket Pro. */
export async function getFeaturedPromo(settings: PricingSettings): Promise<FeaturedPromo | null> {
  const v = await readFeaturedVoucherRow(settings);
  if (!v || !v.applicable_items.includes("pro")) return null;

  const pro = settings.prices.PRO_IDR;
  const raw =
    v.discount_type === "percent" ? Math.floor((pro * v.discount_value) / 100) : v.discount_value;
  const discountIdr = Math.min(Math.max(0, raw), Math.max(0, pro - 1_000));
  return discountIdr > 0 ? { code: v.code, discountIdr } : null;
}
