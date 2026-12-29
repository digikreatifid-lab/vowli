import "server-only";
import { getPricingSettings } from "@/lib/payments/pricingSettings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { TIER_LABEL } from "@/lib/tiers";
import { THEME_LIST } from "@/themes/registry";
import type { InvitationTier } from "@/types/invitation";

export interface CatalogProduct {
  /** Sama dengan id tema, dan dipakai sebagai content_ids di Meta Pixel. */
  id: string;
  title: string;
  description: string;
  tier: InvitationTier;
  tierLabel: string;
  priceIdr: number;
  imagePath: string;
  pagePath: string;
  group: "Minimalis" | "Adat" | "Klasik";
}

const ADAT_IDS = new Set([
  "keraton-kencana", "gigi-balang", "bundo-suntiang", "ulos-toba", "puri-kamboja",
  "siger-parahyangan", "songket-sriwijaya", "balla-kencana", "pinto-aceh", "siger-tapis",
]);

export function appBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://vowli.art").replace(/\/+$/, "");
}

/** Tema yang dimatikan owner di /admin (themes.is_active = false) tidak masuk katalog. */
async function inactiveThemeIds(): Promise<Set<string>> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new Set();
  try {
    const { data } = await createSupabaseAdminClient().from("themes").select("id, is_active");
    return new Set((data ?? []).filter((t) => t.is_active === false).map((t) => t.id));
  } catch {
    return new Set();
  }
}

export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  const [{ prices }, inactive] = await Promise.all([getPricingSettings(), inactiveThemeIds()]);
  const priceFor: Record<InvitationTier, number> = { lite: prices.LITE_IDR, pro: prices.PRO_IDR, gold: prices.GOLD_IDR };
  return THEME_LIST.filter((t) => !inactive.has(t.id)).map((t) => ({
    id: t.id,
    title: `Undangan Pernikahan Digital ${t.name}`,
    description: `${t.description} Undangan pernikahan digital tema ${t.name}: RSVP, galeri foto, musik, amplop digital, dan link dibagikan lewat WhatsApp. Aktif 1 tahun.`,
    tier: t.minTier,
    tierLabel: TIER_LABEL[t.minTier],
    priceIdr: priceFor[t.minTier],
    imagePath: `/katalog/${t.id}.jpg`,
    pagePath: `/katalog/${t.id}`,
    group: t.category === "minimalis" ? "Minimalis" : ADAT_IDS.has(t.id) ? "Adat" : "Klasik",
  }));
}

export async function getCatalogProduct(id: string): Promise<CatalogProduct | null> {
  return (await getCatalogProducts()).find((p) => p.id === id) ?? null;
}

function csvCell(v: string | number): string {
  const s = String(v).replace(/\r?\n/g, " ");
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV katalog sesuai spesifikasi Meta Commerce Manager (data feed terjadwal). */
export function buildMetaCatalogCsv(products: CatalogProduct[]): string {
  const base = appBaseUrl();
  const header = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand", "custom_label_0", "custom_label_1"];
  const rows = products.map((p) =>
    [
      p.id,
      p.title.slice(0, 200),
      p.description.slice(0, 9000),
      "in stock",
      "new",
      `${p.priceIdr} IDR`,
      `${base}${p.pagePath}`,
      `${base}${p.imagePath}`,
      "Vowli",
      p.tierLabel,
      p.group,
    ].map(csvCell).join(","),
  );
  return [header.join(","), ...rows].join("\n") + "\n";
}
