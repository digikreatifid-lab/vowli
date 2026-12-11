import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicInvitationClient } from "@/app/[slug]/PublicInvitationClient";
import {
  buildPublicInvitationMetadata,
  getPublicInvitationBySlug,
  sanitizeGuestQueryParam,
} from "@/lib/invitations/public";
import { parseGuestLang } from "@/lib/i18n/guest";
import { tierHasRsvp } from "@/lib/tiers";
import { parseCountry } from "@/lib/countryProfiles";
import { localizeDemoContent, localizeDemoRsvps } from "@/lib/demoLocalized";
import type { ThemeFooterBrand } from "@/themes/types";

interface PublicSlugPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    to?: string | string[];
    g?: string | string[];
    theme?: string | string[];
    lang?: string | string[];
    country?: string | string[];
  }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: PublicSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const rawTo = Array.isArray(query.to) ? query.to[0] : query.to;
  const { invitation } = await getPublicInvitationBySlug(slug);

  return buildPublicInvitationMetadata({
    invitation,
    guestTo: rawTo,
  });
}

export default async function PublicInvitationPage({
  params,
  searchParams,
}: PublicSlugPageProps) {
  const { slug } = await params;
  const query = await searchParams;

  const { invitation, initialRsvps } = await getPublicInvitationBySlug(slug);

  // Aturan Anti-Curang #1: Akses /[slug] saat Draft (atau tidak ada) WAJIB mengembalikan HTTP 404
  if (!invitation) {
    notFound();
  }

  // Halaman khusus apabila masa aktif 1 tahun telah berakhir
  if (invitation.status === "expired") {
    return (
      <main className="min-h-screen bg-[#FAF8F4] text-stone-900 flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-7 text-center space-y-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">
            vowli.art/{invitation.slug}
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-stone-950">
            Masa Aktif Undangan Telah Berakhir
          </h1>
          <p className="text-xs text-stone-600 leading-relaxed">
            Tautan undangan pernikahan ini telah melewati masa aktif 1 tahun. Apabila Anda pemilik
            undangan, tekan tombol di bawah untuk memperpanjang masa aktif +1 tahun tanpa membuat
            ulang undangan.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-block px-5 py-2.5 rounded-xl bg-stone-950 text-stone-50 text-xs font-semibold hover:bg-stone-800 transition"
            >
              Perpanjang di Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const guestName = sanitizeGuestQueryParam(query.to);
  const rawQrToken = Array.isArray(query.g) ? query.g[0] : query.g;
  const safeQrToken =
    rawQrToken && /^[0-9a-fA-F-]{36}$/.test(rawQrToken.trim()) ? rawQrToken.trim() : null;

  const footerBrand: ThemeFooterBrand =
    invitation.is_whitelabel && invitation.reseller_brand
      ? { kind: "whitelabel", brand: invitation.reseller_brand }
      : invitation.tier === "lite"
        ? { kind: "lite_vowli" }
        : { kind: "none" };

  const rawTheme = Array.isArray(query.theme) ? query.theme[0] : query.theme;
  const effectiveThemeId =
    invitation.slug === "citra-dimas" && rawTheme ? rawTheme : invitation.theme_id;

  const rawLang = Array.isArray(query.lang) ? query.lang[0] : query.lang;
  const lang = parseGuestLang(rawLang ?? invitation.content_json.meta.lang);

  // Paket Lite tidak punya Buku Tamu / RSVP: seksinya disembunyikan di undangan.
  const hasRsvp = tierHasRsvp(invitation.tier);
  // Halaman contoh (citra-dimas) bisa ditampilkan dengan isi contoh per negara: ?country=my|uk|ae
  const rawCountry = Array.isArray(query.country) ? query.country[0] : query.country;
  const demoCountry = invitation.slug === "citra-dimas" ? parseCountry(rawCountry) : "id";
  const baseContent = localizeDemoContent(invitation.content_json, demoCountry);
  const content = hasRsvp
    ? baseContent
    : { ...baseContent, sections: { ...baseContent.sections, rsvp: false } };

  return (
    <PublicInvitationClient
      lang={lang}
      slug={invitation.slug}
      themeId={effectiveThemeId}
      content={content}
      guestName={guestName}
      rsvpEnabled={hasRsvp && Boolean(invitation.content_json.sections.rsvp)}
      hasQrCheckin={invitation.has_qr_checkin}
      guestQrToken={safeQrToken}
      initialRsvps={localizeDemoRsvps(initialRsvps, demoCountry)}
      footerBrand={footerBrand}
    />
  );
}
