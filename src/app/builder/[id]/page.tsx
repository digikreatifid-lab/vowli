import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudioBuilderClient } from "@/app/builder/[id]/StudioBuilderClient";
import { LOCAL_DEMO_PREVIEW_TOKEN } from "@/lib/invitations/public";
import { getFeaturedVoucher, getPricingSettings } from "@/lib/payments/pricingSettings";
import { isR2Configured } from "@/lib/r2";
import type { StudioGuestItem, StudioRsvpItem } from "@/lib/studio/localStore";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { createDefaultInvitationContent, parseInvitationContent } from "@/lib/validators";
import { THEME_REGISTRY } from "@/themes/registry";

export const metadata: Metadata = {
  title: "Studio Builder 9-Tab",
};

export default async function StudioBuilderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; theme?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const initialTab = query.tab ? Number(query.tab) || 1 : 1;
  const validThemeOverride =
    query.theme && THEME_REGISTRY[query.theme] ? query.theme : undefined;

  if (!isSupabaseConfigured() || id === "demo" || id.startsWith("demo-") || id.startsWith("local-")) {
    return (
      <StudioBuilderClient
        invitationId={id}
        mode="local"
        r2Configured={false}
        initialSlug="wulan-brian"
        initialPreviewToken={LOCAL_DEMO_PREVIEW_TOKEN}
        initialTier="pro"
        initialStatus="draft"
        initialPublishedAt={null}
        initialExpiresAt={null}
        initialUpdatedAt={new Date().toISOString()}
        initialIsWhitelabel={false}
        initialWoBrandName=""
        initialWoContact=""
        initialContent={createDefaultInvitationContent()}
        initialGuests={[]}
        initialRsvps={[]}
        initialTab={initialTab}
        requestedThemeOverride={validThemeOverride}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/builder/${id}`)}`);
  }

  const { data: invitation } = await supabase
    .from("invitations")
    .select("*")
    .eq("id", id)
    .or(`owner_id.eq.${user.id},brand_owner_id.eq.${user.id}`)
    .maybeSingle();

  if (!invitation) {
    notFound();
  }
  // WO penerbit yang membantu mengedit undangan klien (bukan pemiliknya).
  const assistMode = invitation.owner_id !== user.id && invitation.brand_owner_id === user.id;

  const content = parseInvitationContent(invitation.content_json);

  const [{ data: reseller }, { data: guestRows }, { data: rsvpRows }] = await Promise.all([
    supabase
      .from("reseller_profiles")
      .select("brand_name, wa_number")
      .eq("user_id", user.id)
      .maybeSingle(),
    invitation.status === "active"
      ? supabase
          .from("guests")
          .select("id, name, is_sent, qr_token")
          .eq("invitation_id", invitation.id)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    invitation.status === "active"
      ? supabase
          .from("rsvps")
          .select("id, guest_name, attendance, pax, message, is_hidden, created_at")
          .eq("invitation_id", invitation.id)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const mappedGuests: StudioGuestItem[] = (guestRows ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    is_sent: g.is_sent,
    qr_token: g.qr_token,
  }));

  // Pilihan makanan: dibaca terpisah supaya halaman tetap jalan bila kolomnya belum ada.
  const dietaryById = new Map<string, string>();
  if (invitation.status === "active") {
    const { data: dRows } = await supabase.from("rsvps").select("id, dietary").eq("invitation_id", invitation.id);
    for (const d of (dRows ?? []) as Array<{ id: string; dietary: string | null }>) if (d.dietary) dietaryById.set(d.id, d.dietary);
  }

  // Voice note tamu: dibaca terpisah supaya halaman tetap jalan bila tabelnya belum ada (migrasi 45).
  const voiceById = new Map<string, { url: string; seconds: number }>();
  if (invitation.status === "active") {
    const base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "").replace(/\/+$/, "");
    const { data: vRows } = await supabase
      .from("rsvp_voices")
      .select("rsvp_id, object_key, seconds")
      .eq("invitation_id", invitation.id);
    if (base) for (const v of vRows ?? []) voiceById.set(v.rsvp_id, { url: `${base}/${v.object_key}`, seconds: v.seconds });
  }

  const mappedRsvps: StudioRsvpItem[] = (rsvpRows ?? []).map((r) => ({
    dietary: dietaryById.get(r.id) ?? null,
    voice_url: voiceById.get(r.id)?.url ?? null,
    voice_seconds: voiceById.get(r.id)?.seconds ?? null,
    id: r.id,
    guest_name: r.guest_name,
    attendance: r.attendance,
    pax: r.pax,
    message: r.message,
    is_hidden: r.is_hidden,
    created_at: r.created_at,
  }));

  const pricing = await getPricingSettings();
  const featuredVoucher = await getFeaturedVoucher(pricing);

  return (
    <StudioBuilderClient
      invitationId={invitation.id}
      mode="cloud"
      r2Configured={isR2Configured()}
      initialSlug={invitation.slug}
      initialPreviewToken={invitation.preview_token}
      initialTier={invitation.tier}
      initialStatus={invitation.status}
      initialPublishedAt={invitation.published_at}
      initialExpiresAt={invitation.expires_at}
      initialUpdatedAt={invitation.updated_at}
      initialIsWhitelabel={invitation.is_whitelabel}
      initialWoBrandName={reseller?.brand_name ?? ""}
      initialWoContact={reseller?.wa_number ?? ""}
      isReseller={Boolean(reseller)}
      assistMode={assistMode}
      initialContent={content}
      initialGuests={mappedGuests}
      initialRsvps={mappedRsvps}
      initialTab={initialTab}
      requestedThemeOverride={validThemeOverride}
      prices={pricing.prices}
      featuredVoucher={featuredVoucher}
    />
  );
}
