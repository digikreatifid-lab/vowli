import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MulaiClient } from "@/app/mulai/MulaiClient";
import { isIsoDate } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { THEME_REGISTRY } from "@/themes/registry";
import { parseCountry } from "@/lib/countryProfiles";
import { authPrefix } from "@/lib/i18n/auth";
import { isActiveMarket } from "@/lib/markets";

export const metadata: Metadata = {
  title: "Mulai Buat Undangan",
  robots: { index: false },
};

/**
 * Pintu masuk tunggal dari iklan / landing: daftar (bila belum), lalu langsung
 * ke editor. Memakai draf terakhir bila ada supaya tidak menumpuk draf kosong.
 */
export default async function MulaiPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; voucher?: string; w?: string; p?: string; d?: string; country?: string }>;
}) {
  const params = await searchParams;
  const cleanNick = (v?: string) =>
    v?.replace(/[^\p{L}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30) || undefined;
  const brideNick = cleanNick(params.w);
  const groomNick = cleanNick(params.p);
  const heroDate = isIsoDate(params.d) ? params.d : undefined;
  const theme = params.theme && THEME_REGISTRY[params.theme] ? params.theme : undefined;
  const voucher = params.voucher?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 40) || undefined;
  const parsedCountry = params.country ? parseCountry(params.country) : undefined;
  const country = parsedCountry && parsedCountry !== "id" && isActiveMarket(parsedCountry) ? parsedCountry : undefined;
  const qs = new URLSearchParams();
  if (country) qs.set("country", country);
  if (theme) qs.set("theme", theme);
  if (voucher) qs.set("voucher", voucher);
  if (brideNick && groomNick) {
    qs.set("w", brideNick);
    qs.set("p", groomNick);
  }
  if (heroDate) qs.set("d", heroDate);
  const self = `/mulai${qs.size ? `?${qs.toString()}` : ""}`;

  if (!isSupabaseConfigured()) {
    return <MulaiClient mode="local" country={country} theme={theme} brideNick={brideNick} groomNick={groomNick} heroDate={heroDate} suffix={theme ? `?theme=${encodeURIComponent(theme)}` : ""} />;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`${authPrefix(country)}/register?next=${encodeURIComponent(self)}`);
  }

  const { data: draftRows } = await supabase
    .from("invitations")
    .select("id, content_json")
    .eq("owner_id", user.id)
    .eq("status", "draft")
    .order("updated_at", { ascending: false })
    .limit(country ? 10 : 1);
  const drafts = (draftRows ?? []) as Array<{ id: string; content_json?: { meta?: { country?: string } } }>;
  // Pintu negara hanya memakai ulang draf negara yang sama.
  const draft = country
    ? drafts.find((d) => d.content_json?.meta?.country === country)
    : drafts[0];

  const builderQs = new URLSearchParams();
  if (theme) builderQs.set("theme", theme);
  if (voucher) builderQs.set("voucher", voucher);
  const suffix = builderQs.size ? `?${builderQs.toString()}` : "";

  if (draft?.id) {
    redirect(`/builder/${encodeURIComponent(draft.id)}${suffix}`);
  }

  return <MulaiClient mode="cloud" country={country} theme={theme} brideNick={brideNick} groomNick={groomNick} heroDate={heroDate} suffix={suffix} />;
}
