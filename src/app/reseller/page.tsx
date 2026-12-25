import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  ResellerClient,
  type QuotaLedgerViewItem,
} from "@/app/reseller/ResellerClient";
import { getFeaturedVoucher, getPricingSettings } from "@/lib/payments/pricingSettings";
import { isR2Configured } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { THEME_LIST } from "@/themes/registry";

const THEME_OPTIONS = THEME_LIST.map((t) => ({ id: t.id, name: t.name }));

export const metadata: Metadata = {
  title: "Portal Reseller & WO White-Label",
};

export default async function ResellerPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ResellerClient
        mode="local"
        r2Configured={false}
        themeOptions={THEME_OPTIONS}
        initialBrandName="Aurelia Wedding Planner"
        initialWaNumber="@aurelia.wedding"
        initialLogoUrl={null}
        initialQuotaBalance={10}
        initialQuotaExpiresAt={new Date(Date.now() + 365 * 86_400_000).toISOString()}
        initialLedgers={[
          {
            id: "demo-ledger-1",
            delta: 10,
            balance_after: 10,
            reason: "purchase",
            note: "Saldo awal contoh Paket 10 Kuota WO",
            created_at: new Date().toISOString(),
          },
        ]}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/reseller");
  }

  const [{ data: reseller }, { data: ledgerRows }] = await Promise.all([
    supabase
      .from("reseller_profiles")
      .select("brand_name, wa_number, logo_url, quota_balance, quota_expires_at, landing_enabled, landing_slug, landing_tagline, landing_themes")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("quota_ledgers")
      .select("id, delta, balance_after, reason, note, created_at")
      .eq("reseller_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const mappedLedgers: QuotaLedgerViewItem[] = (ledgerRows ?? []).map((row) => ({
    id: row.id,
    delta: row.delta,
    balance_after: row.balance_after,
    reason: row.reason,
    note: row.note,
    created_at: row.created_at,
  }));

  const pricing = await getPricingSettings();
  const featuredVoucher = await getFeaturedVoucher(pricing);

  return (
    <ResellerClient
      mode="cloud"
      r2Configured={isR2Configured()}
      initialBrandName={reseller?.brand_name ?? ""}
      initialWaNumber={reseller?.wa_number ?? ""}
      initialLogoUrl={reseller?.logo_url ?? null}
      initialQuotaBalance={reseller?.quota_balance ?? 0}
      initialQuotaExpiresAt={reseller?.quota_expires_at ?? null}
      initialLedgers={mappedLedgers}
      prices={pricing.prices}
      featuredVoucher={featuredVoucher}
      themeOptions={THEME_OPTIONS}
      initialLanding={{
        enabled: reseller?.landing_enabled ?? false,
        slug: reseller?.landing_slug ?? "",
        tagline: reseller?.landing_tagline ?? "",
        themes: reseller?.landing_themes ?? [],
      }}
    />
  );
}
