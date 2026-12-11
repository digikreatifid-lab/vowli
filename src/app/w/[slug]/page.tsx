import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { normalizeIndonesianPhone, resolveInstagram } from "@/lib/format";
import { sanitizeSlug } from "@/lib/validators";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { TIER_LABEL } from "@/lib/tiers";
import { THEME_LIST } from "@/themes/registry";

export const dynamic = "force-dynamic";

interface WoLandingProps {
  params: Promise<{ slug: string }>;
}

interface WoLanding {
  brandName: string;
  logoUrl: string | null;
  tagline: string;
  themeIds: string[];
  contact: { kind: "wa"; phone: string } | { kind: "ig"; url: string; handle: string } | null;
}

const SCENE_OVERRIDE: Record<string, string> = {
  "moon-navy": "/images/demo/moon-navy-scene.webp",
  "midnight-emerald": "/images/demo/midnight-emerald-scene.webp",
  seraphine: "/images/demo/seraphine-toile-scene.webp",
};

function sceneFor(id: string): string {
  return SCENE_OVERRIDE[id] ?? `/themes/${id}/scene.webp`;
}

async function loadLanding(rawSlug: string): Promise<WoLanding | null> {
  if (!isSupabaseConfigured()) return null;
  const slug = sanitizeSlug(rawSlug);
  if (!slug) return null;
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("reseller_profiles")
    .select("brand_name, logo_url, wa_number, landing_enabled, landing_tagline, landing_themes")
    .eq("landing_slug", slug)
    .maybeSingle();
  if (!data || !data.landing_enabled) return null;

  const raw = (data.wa_number ?? "").trim();
  const phone = normalizeIndonesianPhone(raw);
  const ig = phone ? null : resolveInstagram(raw);
  const known = new Set(THEME_LIST.map((t) => t.id));
  const picked = (data.landing_themes ?? []).filter((id) => known.has(id));

  return {
    brandName: data.brand_name || "Wedding Organizer",
    logoUrl: data.logo_url,
    tagline: data.landing_tagline?.trim() || "",
    themeIds: picked.length ? picked : THEME_LIST.map((t) => t.id),
    contact: phone ? { kind: "wa", phone } : ig ? { kind: "ig", url: ig.url, handle: ig.handle } : null,
  };
}

export async function generateMetadata({ params }: WoLandingProps): Promise<Metadata> {
  const { slug } = await params;
  const lp = await loadLanding(slug);
  if (!lp) return { title: "Halaman tidak ditemukan", robots: { index: false } };
  const title = `${lp.brandName} · Undangan Pernikahan Digital`;
  const description =
    lp.tagline || `Pilih tema undangan pernikahan digital dari ${lp.brandName}, lalu pesan lewat WhatsApp.`;
  return {
    title: { absolute: title },
    description,
    openGraph: { title, description, type: "website", images: lp.logoUrl ? [lp.logoUrl] : undefined },
  };
}

function waHref(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export default async function WoLandingPage({ params }: WoLandingProps) {
  const { slug } = await params;
  const lp = await loadLanding(slug);
  if (!lp) notFound();

  const themes = lp.themeIds
    .map((id) => THEME_LIST.find((t) => t.id === id))
    .filter((t): t is (typeof THEME_LIST)[number] => Boolean(t));

  const orderText = (themeName?: string) =>
    themeName
      ? `Halo ${lp.brandName}, saya tertarik memesan undangan digital dengan tema ${themeName}. Bisa dibantu?`
      : `Halo ${lp.brandName}, saya ingin memesan undangan pernikahan digital. Bisa dibantu?`;

  const contactHref = (themeName?: string): string | null =>
    lp.contact?.kind === "wa" ? waHref(lp.contact.phone, orderText(themeName)) : lp.contact?.kind === "ig" ? lp.contact.url : null;
  const contactLabel = lp.contact?.kind === "ig" ? "Hubungi lewat Instagram" : "Pesan lewat WhatsApp";
  const initial = (lp.brandName.trim()[0] || "W").toUpperCase();
  const mainHref = contactHref();

  return (
    <div className="min-h-screen bg-vowli-ivory text-vowli-ink">
      <header className="sticky top-0 z-30 border-b border-vowli-border bg-vowli-ivory/90 backdrop-blur">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {lp.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={lp.logoUrl} alt="" className="w-9 h-9 rounded-full object-cover border border-vowli-border" />
            ) : (
              <span className="w-9 h-9 rounded-full bg-vowli-ink text-white flex items-center justify-center font-editorial text-lg">
                {initial}
              </span>
            )}
            <span className="font-editorial text-xl font-semibold truncate">{lp.brandName}</span>
          </div>
          {mainHref && (
            <a
              href={mainHref}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center h-10 px-5 rounded-full bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors"
            >
              Hubungi kami
            </a>
          )}
        </div>
      </header>

      <main>
        <section className="max-w-5xl mx-auto px-5 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <p className="text-sm font-semibold text-vowli-gold-deep">Undangan pernikahan digital</p>
          <h1 className="font-editorial text-[2.6rem] sm:text-6xl leading-[1.05] font-semibold mt-3 max-w-2xl">
            Undangan yang cantik, dibuat bersama {lp.brandName}.
          </h1>
          <p className="text-base sm:text-lg text-vowli-muted mt-5 max-w-xl leading-relaxed">
            {lp.tagline || "Pilih tema, kirim data pernikahan Anda lewat WhatsApp, dan kami siapkan undangan yang siap dibagikan ke keluarga dan tamu."}
          </p>
          <div className="flex flex-wrap gap-3 mt-8">
            {mainHref && (
              <a
                href={mainHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors"
              >
                {contactLabel}
              </a>
            )}
            <a
              href="#tema"
              className="inline-flex items-center justify-center h-12 px-7 rounded-full border border-vowli-border bg-white text-sm font-semibold hover:border-vowli-ink transition-colors"
            >
              Lihat pilihan tema
            </a>
          </div>
        </section>

        <section id="tema" className="border-y border-vowli-border bg-white scroll-mt-16">
          <div className="max-w-5xl mx-auto px-5 py-14">
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold">Pilih tema undangan</h2>
            <p className="text-vowli-muted mt-2 max-w-lg">Ketuk contoh untuk melihat undangan lengkap dengan musik dan animasinya.</p>
            <ul className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mt-8">
              {themes.map((t) => {
                const href = contactHref(t.name);
                return (
                  <li key={t.id} className="rounded-2xl border border-vowli-border bg-vowli-ivory overflow-hidden flex flex-col">
                    <a
                      href={`/citra-dimas?theme=${encodeURIComponent(t.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block relative aspect-[3/4] overflow-hidden bg-vowli-bg"
                      aria-label={`Lihat contoh tema ${t.name}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sceneFor(t.id)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </a>
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col gap-3">
                      <div>
                        <h3 className="font-editorial text-xl font-semibold leading-tight">{t.name}</h3>
                        <p className="text-xs text-vowli-muted mt-1 line-clamp-2">{t.description}</p>
                      </div>
                      <div className="mt-auto flex flex-wrap gap-2">
                        <a
                          href={`/citra-dimas?theme=${encodeURIComponent(t.id)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center h-9 px-4 rounded-full border border-vowli-border bg-white text-xs font-semibold hover:border-vowli-ink transition-colors"
                        >
                          Lihat contoh
                        </a>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center h-9 px-4 rounded-full bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] transition-colors"
                          >
                            Pilih tema ini
                          </a>
                        )}
                      </div>
                      <span className="sr-only">Paket {TIER_LABEL[t.minTier]}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-5 py-14">
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold">Cara memesan</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-8 mt-8">
            {[
              { t: "Pilih tema", d: "Lihat contoh, lalu tentukan tema yang paling cocok dengan pernikahan Anda." },
              { t: "Kirim data lewat WhatsApp", d: "Nama mempelai, tanggal, lokasi acara, dan foto. Kami yang menyusunnya." },
              { t: "Terima tautan undangan", d: "Undangan siap dibagikan ke tamu, lengkap dengan RSVP dan peta lokasi." },
            ].map((s, i) => (
              <li key={s.t}>
                <span className="font-editorial text-4xl text-vowli-gold-deep">{i + 1}</span>
                <h3 className="font-semibold mt-1">{s.t}</h3>
                <p className="text-sm text-vowli-muted mt-1.5 leading-relaxed">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-vowli-border bg-white">
          <div className="max-w-5xl mx-auto px-5 py-14">
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold">Sudah termasuk</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3 mt-6 text-sm">
              {[
                "Tautan undangan dengan nama tamu otomatis",
                "Musik latar dan animasi pembuka",
                "Peta lokasi acara dan tombol tambah ke kalender",
                "RSVP dan ucapan dari tamu",
                "Amplop digital dan nomor rekening yang bisa disalin",
                "Galeri foto dan cerita cinta",
              ].map((f) => (
                <li key={f} className="flex gap-2.5">
                  <span aria-hidden="true" className="text-vowli-gold-deep">✓</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {mainHref && (
              <a
                href={mainHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors mt-9"
              >
                {contactLabel}
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-vowli-border">
        <div className="max-w-5xl mx-auto px-5 py-6 text-xs text-vowli-muted flex flex-wrap justify-between gap-2">
          <span>© {lp.brandName}</span>
          <span>Undangan dibuat dengan teknologi Vowli</span>
        </div>
      </footer>

      {mainHref && (
        <a
          href={mainHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={contactLabel}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 h-12 px-5 rounded-full bg-[#25D366] text-white text-sm font-bold shadow-lg"
        >
          {lp.contact?.kind === "ig" ? "Instagram" : "Chat WhatsApp"}
        </a>
      )}
    </div>
  );
}
