import { parseGuestLang } from "@/lib/i18n/guest";
import { GuestLangProvider } from "@/lib/i18n/GuestLangProvider";
import type { Metadata } from "next";
import Link from "next/link";
import {
  buildPreviewInvitationMetadata,
  getPreviewInvitationByToken,
  sanitizeGuestQueryParam,
} from "@/lib/invitations/public";
import { getThemeDefinition } from "@/themes/registry";

interface PreviewSlugPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string; to?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: PreviewSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  // Selalu noindex, nofollow, dan TANPA og:image pada rute /preview/[slug]
  return buildPreviewInvitationMetadata(slug);
}

export default async function PreviewInvitationPage({
  params,
  searchParams,
}: PreviewSlugPageProps) {
  const { slug } = await params;
  const query = await searchParams;

  const preview = await getPreviewInvitationByToken(slug, query.token);

  if (!preview) {
    return (
      <main className="min-h-screen bg-[#FAF8F4] text-stone-900 flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-7 text-center space-y-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800">
            Pratinjau Draf 48 Jam
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-stone-950">
            Tautan Pratinjau Tidak Valid atau Kedaluwarsa
          </h1>
          <p className="text-xs text-stone-600 leading-relaxed">
            Token pratinjau draf hanya berlaku selama 48 jam demi mencegah penyebaran tautan sebelum
            aktivasi. Buka <strong>Studio Builder (Tab 8)</strong> untuk membuat token pratinjau
            baru atau mengaktifkan undangan.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-block px-5 py-2.5 rounded-xl bg-stone-950 text-stone-50 text-xs font-semibold hover:bg-stone-800 transition"
            >
              Buka Dashboard Saya
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const guestName = sanitizeGuestQueryParam(query.to);
  const themeDef = getThemeDefinition(preview.theme_id);
  const ThemeComponent = themeDef.Component;

  return (
    <main className="relative min-h-screen bg-[#ECE8E0] flex justify-center overflow-hidden">
      {/* Watermark Diagonal Anti-Curang di Seluruh Layar Pratinjau */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-40 overflow-hidden flex flex-col justify-around opacity-25"
      >
        {[0, 1, 2, 3, 4].map((rowIdx) => (
          <div
            key={rowIdx}
            className="whitespace-nowrap text-center text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-stone-900 -rotate-24"
          >
            PRATINJAU DRAF VOWLI · BELUM AKTIF · PRATINJAU DRAF VOWLI · BELUM AKTIF
          </div>
        ))}
      </div>

      <div className="relative w-full max-w-[430px] min-h-screen bg-white shadow-xl">
        <GuestLangProvider lang={parseGuestLang(preview.content_json.meta.lang)}>
        <ThemeComponent
          content={preview.content_json}
          guestName={guestName}
          mode="preview"
          rsvpEnabled={false}
          rsvps={[]}
          footerBrand={{ kind: "lite_vowli" }}
        />
        </GuestLangProvider>
      </div>
    </main>
  );
}
