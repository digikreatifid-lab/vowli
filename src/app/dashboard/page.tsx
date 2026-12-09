import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  DashboardClient,
  type DashboardHandedOverItem,
  type DashboardSummaryItem,
} from "@/app/dashboard/DashboardClient";
import { cookies } from "next/headers";
import { COUNTRY_COOKIE, resolveAccountCountry } from "@/lib/accountCountry";
import { authPrefix, makeAuthT } from "@/lib/i18n/auth";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { formatCoupleNickTitle } from "@/lib/format";
import { getPricingSettings } from "@/lib/payments/pricingSettings";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { parseInvitationContent } from "@/lib/validators";

export const metadata: Metadata = {
  title: "Dashboard Undangan",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    return (
      <DashboardClient
        mode="local"
        userName="Pengantin / Studio Lokal"
        userRole="user"
        woQuotaBalance={null}
        initialInvitations={[]}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const cookieCountry = (await cookies()).get(COUNTRY_COOKIE)?.value ?? null;
  if (!user) {
    redirect(`${authPrefix(resolveAccountCountry({ cookieCountry }))}/login?next=/dashboard`);
  }

  const [{ data: profile }, { data: reseller }, { data: rows }] = await Promise.all([
    supabase.from("profiles").select("name, role").eq("id", user.id).maybeSingle(),
    supabase
      .from("reseller_profiles")
      .select("quota_balance")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("invitations")
      .select(
        "id, slug, theme_id, tier, status, is_whitelabel, has_qr_checkin, checkin_key, media_purged_at, expires_at, renewal_count, updated_at, content_json",
      )
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const latestContent = rows?.[0] ? parseInvitationContent(rows[0].content_json) : null;
  const country = resolveAccountCountry({
    metadataCountry: user.user_metadata?.country,
    cookieCountry,
    latestInvitationCountry: latestContent?.meta.country ?? null,
  });

  const summaries: DashboardSummaryItem[] = (rows ?? []).map((row) => {
    const content = parseInvitationContent(row.content_json);
    return {
      id: row.id,
      title: formatCoupleNickTitle(content.couple, content.couple_order),
      slug: row.slug,
      theme_id: row.theme_id,
      tier: row.tier,
      status: row.status,
      is_whitelabel: row.is_whitelabel,
      has_qr_checkin: row.has_qr_checkin,
      checkin_key: row.checkin_key,
      media_purged_at: row.media_purged_at,
      expires_at: row.expires_at,
      renewal_count: row.renewal_count,
      updated_at: row.updated_at,
    };
  });

  const { data: handedRows } = await supabase
    .from("invitations")
    .select("id, slug, status, expires_at, content_json")
    .eq("brand_owner_id", user.id)
    .order("created_at", { ascending: false });
  const handedOver: DashboardHandedOverItem[] = (handedRows ?? []).map((row) => {
    const content = parseInvitationContent(row.content_json);
    return {
      id: row.id,
      title: formatCoupleNickTitle(content.couple, content.couple_order),
      slug: row.slug,
      status: row.status,
      expires_at: row.expires_at,
    };
  });

  // Pengguna baru tanpa undangan langsung dibawa ke editor, bukan dashboard kosong.
  if (summaries.length === 0 && handedOver.length === 0 && (profile?.role ?? "user") === "user") {
    redirect(country !== "id" ? `/mulai?country=${country}` : "/mulai");
  }

  return (
    <DashboardClient
      mode="cloud"
      userName={profile?.name || user.email || (country === "id" ? "Pengguna Vowli" : "Vowli")}
      userRole={profile?.role ?? "user"}
      woQuotaBalance={reseller?.quota_balance ?? null}
      initialInvitations={summaries}
      handedOver={handedOver}
      prices={(await getPricingSettings()).prices}
      country={country}
      supportWa={getAdminWhatsappNumber()}
    />
  );
}
