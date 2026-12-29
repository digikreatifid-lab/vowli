"use client";

import "@fontsource/yeseva-one/latin-400.css";
import "@/components/landing/home/home.css";
import { CalendarDays, ImagePlus, Menu, Pencil, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AskWhatsappButton } from "@/components/landing/AskWhatsappButton";
import { isIsoDate, type DemoSection } from "@/components/landing/home/demoProtocol";
import { GuestMessages } from "@/components/landing/home/GuestMessages";
import type { LandingLook, LandingTheme, LandingThemeGroup } from "@/components/landing/home/landingThemes";
import { Pricing, type Audience } from "@/components/landing/home/Pricing";
import { shrinkPhoto } from "@/components/landing/home/shrinkPhoto";
import { Stage, type StageHandle } from "@/components/landing/home/Stage";
import { ThemeRail } from "@/components/landing/home/ThemeRail";
import { ThemeWall } from "@/components/landing/home/ThemeWall";
import { RegionSuggest } from "@/components/landing/RegionSuggest";
import { SocialProofToast } from "@/components/landing/SocialProofToast";
import { VowliLogo } from "@/components/brand/VowliLogo";
import { trackPixel } from "@/lib/analytics/metaPixel";
import { formatIndonesianDateLong, formatRupiah } from "@/lib/format";
import { DEFAULT_PRICE_TABLE, type FeaturedPromo, type PriceTable } from "@/lib/payments/priceTable";
import { normalizeVoucherCode } from "@/lib/promo/storedVoucher";
import { TIER_LABEL } from "@/lib/tiers";
import { sanitizeSlug } from "@/lib/validators";
import type { InvitationTier } from "@/types/invitation";

/**
 * Halaman depan Vowli. Satu undangan sungguhan berjalan di dalam bingkai HP dan ikut
 * menemani pengunjung menggulir halaman; seluruh halaman memakai warna tema yang dipilih.
 */

const SAMPLE_BRIDE = "Citra";
const SAMPLE_GROOM = "Dimas";
const SAMPLE_GUEST = "Keluarga Besar Hendra";

const NAV_LINKS: ReadonlyArray<{ href: string; label: string; wo?: boolean }> = [
  { href: "#tema", label: "Tema" },
  { href: "#sebar", label: "Sebar ke tamu" },
  { href: "#harga", label: "Harga" },
  { href: "#harga", label: "Untuk WO", wo: true },
];

const STEPS: ReadonlyArray<{ title: string; body: string }> = [
  { title: "Isi data dari HP", body: "Daftar dengan email, lalu isi nama, tanggal, lokasi, dan foto. Tema bisa diganti kapan saja." },
  { title: "Kirim pratinjau ke keluarga", body: "Setiap ketikan langsung terlihat. Minta pendapat dulu, ubah sepuasnya, belum ada biaya." },
  { title: "Bayar dengan QRIS, lalu sebar", body: "Undangan aktif setelah pembayaran terkonfirmasi. Pesan WhatsApp untuk tiap tamu sudah tersusun." },
];

const FAQS: ReadonlyArray<{ q: string; a: (p: PriceTable) => string }> = [
  {
    q: "Apakah benar-benar gratis untuk mencoba?",
    a: () => "Ya. Menyusun undangan dan melihat pratinjaunya tidak dikenai biaya. Kalian membayar saat ingin mengaktifkan undangan untuk disebar.",
  },
  {
    q: "Berapa lama undangan aktif?",
    a: (p) => `365 hari sejak pembayaran. Setelah itu bisa diperpanjang mulai ${formatRupiah(p.RENEW_LITE_IDR)} untuk satu tahun lagi.`,
  },
  {
    q: "Bagaimana cara membayar?",
    a: () => "Lewat QRIS dari aplikasi bank atau dompet digital apa pun. Undangan aktif setelah pembayaran terkonfirmasi.",
  },
  {
    q: "Apa bedanya paket Lite, Pro, dan Gold?",
    a: () =>
      "Lite memakai tema Lite dan menampilkan penanda kecil Vowli. Pro membuka semua tema Lite, Pro, dan Minimalist tanpa penanda, menambah buku tamu dan RSVP, video YouTube, serta unggah musik MP3. Gold berisi semua isi Pro ditambah tema adat Nusantara.",
  },
  {
    q: "Salah tulis atau ganti jam acara setelah disebar, bagaimana?",
    a: () => "Ubah dari dashboard. Tamu yang membuka tautan yang sama langsung melihat versi terbaru.",
  },
  {
    q: "Bisa ganti tema setelah mengisi data?",
    a: () => "Bisa. Isi data tetap tersimpan saat kalian berganti tema, selama temanya termasuk dalam paket kalian.",
  },
  {
    q: "Saya Wedding Organizer. Apakah ada paket khusus?",
    a: (p) =>
      `Ada. Beli kuota ${formatRupiah(p.WO_QUOTA_10_IDR)} untuk 10 klien atau ${formatRupiah(p.WO_QUOTA_25_IDR)} untuk 25 klien, lalu tampilkan nama, logo, dan WhatsApp Anda di setiap undangan.`,
  },
];

function lookVars(look: LandingLook): CSSProperties {
  return Object.fromEntries(
    Object.entries(look).map(([key, value]) => [`--w-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, value]),
  ) as CSSProperties;
}

/** Kolom nama di dalam judul: lebarnya mengikuti huruf yang diketik. */
function NameField({
  id,
  label,
  value,
  sample,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  sample: string;
  onChange: (v: string) => void;
}) {
  return (
    <span className="vh-name">
      <span aria-hidden="true">{value || sample}</span>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={sample}
        maxLength={14}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onChange={(e) => onChange(e.target.value)}
      />
    </span>
  );
}

function TourStep({
  section,
  title,
  children,
  onSee,
}: {
  section: DemoSection;
  title: string;
  children: ReactNode;
  onSee: (section: DemoSection) => void;
}) {
  return (
    <section className="vh-step" data-tour={section}>
      <h2 className="vh-h2">{title}</h2>
      {children}
      <button type="button" className="vh-see" onClick={() => onSee(section)}>
        Buka bagian ini satu layar penuh
      </button>
    </section>
  );
}

interface InteractiveLandingClientProps {
  /** Harga aktif dari /admin, tab Harga. */
  prices?: PriceTable;
  /** Promo yang ditonjolkan di paket Pro (diatur di /admin, tab Harga). */
  featuredPromo?: FeaturedPromo | null;
  themes: ReadonlyArray<LandingTheme>;
  openingThemeId: string;
  /** Tanggal contoh di undangan demo, YYYY-MM-DD. */
  openingDate: string;
}

export function InteractiveLandingClient({
  prices = DEFAULT_PRICE_TABLE,
  featuredPromo = null,
  themes,
  openingThemeId,
  openingDate,
}: InteractiveLandingClientProps) {
  const [themeId, setThemeId] = useState(openingThemeId);
  const [brideName, setBrideName] = useState(SAMPLE_BRIDE);
  const [groomName, setGroomName] = useState(SAMPLE_GROOM);
  const [date, setDate] = useState(openingDate);
  const [guest, setGuest] = useState(SAMPLE_GUEST);
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [audience, setAudience] = useState<Audience>("b2c");
  const [promoActive, setPromoActive] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const stage = useRef<StageHandle>(null);
  const storyRef = useRef<HTMLDivElement>(null);

  const [adVoucher, setAdVoucher] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    // Hanya kode di tautan yang sedang dibuka. Kode lama di browser tidak ikut dibawa,
    // supaya promo pilihan owner di admin yang dipakai.
    setAdVoucher(normalizeVoucherCode(p.get("voucher") ?? p.get("promo")));
  }, []);

  const theme = themes.find((t) => t.id === themeId) ?? themes[0]!;
  const bride = brideName.trim() || SAMPLE_BRIDE;
  const groom = groomName.trim() || SAMPLE_GROOM;
  const couple = `${bride} & ${groom}`;
  const slug = useMemo(() => sanitizeSlug(`${bride}-${groom}`) || "citra-dimas", [bride, groom]);

  // Satu pintu masuk: daftar (bila perlu) lalu langsung ke editor undangan sendiri.
  const startHref = (forTheme: string = theme.id) => {
    const qs = new URLSearchParams({ theme: forTheme });
    // Nama yang sudah diketik ikut ke draf (tidak perlu mengetik ulang).
    if (bride !== SAMPLE_BRIDE || groom !== SAMPLE_GROOM) {
      qs.set("w", bride.slice(0, 30));
      qs.set("p", groom.slice(0, 30));
    }
    const code = adVoucher ?? (featuredPromo && promoActive ? featuredPromo.code : null);
    if (code) qs.set("voucher", code);
    return `/mulai?${qs.toString()}`;
  };
  // Tombol paket memakai tema yang sedang dilihat, atau tema pembuka, atau tema pertama di paket itu.
  const opening = themes.find((t) => t.id === openingThemeId);
  const hrefFor = (tier: InvitationTier) =>
    startHref([theme, opening, ...themes].find((t) => t?.tier === tier)?.id);

  const discount = featuredPromo && promoActive ? featuredPromo.discountIdr : 0;
  const tierPrice = (tier: InvitationTier) =>
    tier === "lite" ? prices.LITE_IDR : tier === "gold" ? prices.GOLD_IDR : prices.PRO_IDR - discount;
  const priceOf = (group: LandingThemeGroup) => formatRupiah(tierPrice(group === "minimalis" ? "pro" : group));
  const packageLine = `Paket ${TIER_LABEL[theme.tier]} ${formatRupiah(tierPrice(theme.tier))}, aktif 365 hari${
    theme.tier === "pro" && discount > 0 ? ` dengan kode ${featuredPromo?.code}` : ""
  }`;

  const step = useCallback(
    (direction: 1 | -1) =>
      setThemeId((id) => {
        const at = themes.findIndex((t) => t.id === id);
        return themes[(at + direction + themes.length) % themes.length]?.id ?? id;
      }),
    [themes],
  );

  function openTheme(id: string) {
    setThemeId(id);
    stage.current?.expand("cover");
    const picked = themes.find((t) => t.id === id);
    if (picked) {
      trackPixel("ViewContent", {
        content_ids: [id],
        content_type: "product",
        content_name: picked.name,
        value: tierPrice(picked.tier),
        currency: "IDR",
      });
    }
  }

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    try {
      const url = await shrinkPhoto(file);
      setPhoto((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return { url, name: file.name };
      });
      stage.current?.go("hero");
    } catch {
      setPhotoError("Foto ini tidak bisa dibuka. Coba pakai file JPG atau PNG.");
    }
  }

  // Saat halaman digulir, undangan di HP berpindah ke bagian yang sedang dijelaskan.
  useEffect(() => {
    const steps = Array.from(storyRef.current?.querySelectorAll<HTMLElement>("[data-tour]") ?? []);
    const passed = new Set<Element>();
    let active: HTMLElement | undefined;
    // Satu langkah dianggap aktif begitu tepi atasnya melewati garis pemicu: tengah layar di
    // desktop, area teks di bawah HP pada layar kecil. Sebelum langkah pertama: sampul.
    const line = window.matchMedia("(min-width: 900px)").matches ? "-50%" : "-22%";
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) passed.add(e.target);
          else passed.delete(e.target);
        }
        const next = steps.filter((s) => passed.has(s)).pop();
        if (next === active) return;
        active = next;
        for (const s of steps) s.dataset.current = String(s === next);
        stage.current?.go((next?.dataset.tour as DemoSection | undefined) ?? "cover");
      },
      { rootMargin: `100000px 0px ${line} 0px` },
    );
    for (const s of steps) io.observe(s);
    return () => io.disconnect();
  }, []);

  const seeSection = (section: DemoSection) => stage.current?.expand(section);
  const goldCount = themes.filter((t) => t.tier === "gold").length;
  const liteCount = themes.filter((t) => t.tier === "lite").length;
  // Ruang untuk ikon pensil di baris pertama, dan "& ," di baris kedua.
  const longest = Math.max(bride.length + 2, groom.length + 3);

  return (
    <div className="vh vowli-ui" style={lookVars(theme.look)} data-dark={theme.dark}>
      <SocialProofToast lang="id" />
      <RegionSuggest />

      <header className="vh-header" inert={expanded}>
        <div className="vh-header-in">
          <Link href="/" aria-label="Vowli, beranda">
            <VowliLogo markSize={36} tone={theme.dark ? "dark" : "light"} />
          </Link>
          <nav aria-label="Menu utama" className="vh-nav">
            {NAV_LINKS.map((n) => (
              <a key={n.label} href={n.href} onClick={() => setAudience(n.wo ? "wo" : "b2c")}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="vh-header-end">
            <Link href="/login" className="vh-login">
              Masuk
            </Link>
            <Link href={startHref()} className="vh-btn vh-btn-main vh-btn-small">
              Buat undangan
            </Link>
            <button type="button" className="vh-icon vh-burger" aria-label={menuOpen ? "Tutup menu" : "Buka menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav aria-label="Menu seluler" className="vh-menu">
            {[...NAV_LINKS, { href: "/login", label: "Masuk", wo: false }].map((n) => (
              <a
                key={n.label}
                href={n.href}
                onClick={() => {
                  setAudience(n.wo ? "wo" : "b2c");
                  setMenuOpen(false);
                }}
              >
                {n.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main>
        <div ref={storyRef} className="vh-story">
          <div className="vh-intro" inert={expanded}>
            <h1 className="vh-h1" style={{ "--len": longest } as CSSProperties}>
              <span className="sr-only">Buat undangan pernikahan digital untuk </span>
              <span className="vh-h1-names">
                <span className="vh-h1-first">
                  <NameField id="vh-bride" label="Nama panggilan mempelai wanita" value={brideName} sample={SAMPLE_BRIDE} onChange={setBrideName} />
                  <label htmlFor="vh-bride" className="vh-pencil" title="Ganti nama">
                    <Pencil aria-hidden="true" />
                  </label>
                </span>
                <span className="vh-h1-second">
                  &amp; <NameField id="vh-groom" label="Nama panggilan mempelai pria" value={groomName} sample={SAMPLE_GROOM} onChange={setGroomName} />,
                </span>
              </span>
              <span className="vh-h1-rest">undangan kalian sudah jadi.</span>
            </h1>
          </div>

          <Stage
            ref={stage}
            theme={theme}
            demo={{ themeId: theme.id, bride, groom, date, guest, photoUrl: photo?.url ?? null }}
            packageLine={packageLine}
            startHref={startHref()}
            onStep={step}
            onExpandedChange={setExpanded}
          />
          <ThemeRail themes={themes} activeId={theme.id} onPick={setThemeId} />

          <div className="vh-try" inert={expanded}>
            <p className="vh-lead">
              Ketik nama kalian di judul, pilih tema, lalu buka undangannya di layar ini. Menyusunnya gratis, bayar saat siap disebar.
            </p>
            <div className="vh-try-row">
              <label className="vh-pick">
                <ImagePlus aria-hidden="true" />
                <span>{photo ? "Ganti foto" : "Pasang foto kalian"}</span>
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
              </label>
              <label className="vh-pick">
                <CalendarDays aria-hidden="true" />
                <span>{formatIndonesianDateLong(date).replace(/^\S+ /, "")}</span>
                <input
                  type="date"
                  aria-label="Tanggal acara"
                  value={date}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker();
                    } catch {
                      // Peramban lama: kolom tanggal tetap bisa diketik.
                    }
                  }}
                  onChange={(e) => isIsoDate(e.target.value) && setDate(e.target.value)}
                />
              </label>
            </div>
            <p className="vh-note" role={photoError ? "alert" : undefined}>
              {photoError ?? (photo ? "Foto kalian terpasang. Foto hanya tampil di layar ini dan tidak diunggah." : "Foto hanya tampil di layar ini dan tidak diunggah.")}
            </p>
            <div className="vh-cta">
              <Link href={startHref()} className="vh-btn vh-btn-main">
                Buat undangan gratis
              </Link>
              <p>
                <strong>{theme.name}</strong> {packageLine}
              </p>
            </div>
          </div>

          <div className="vh-tour" inert={expanded}>
            <TourStep section="cover" title="Tamu disambut dengan namanya" onSee={seeSection}>
              <p className="vh-lead">Nama di sampul berganti untuk setiap tamu. Begitu sampul dibuka, lagu pilihan kalian ikut berputar.</p>
              <label className="vh-label" htmlFor="vh-guest">
                Tulis nama satu tamu
              </label>
              <input id="vh-guest" className="vh-input" value={guest} maxLength={40} autoComplete="off" onChange={(e) => setGuest(e.target.value)} />
            </TourStep>
            <TourStep section="acara" title="Jam, tempat, dan peta di satu layar" onSee={seeSection}>
              <p className="vh-lead">Akad dan resepsi tampil terpisah. Satu ketukan membuka Google Maps atau menyimpan tanggalnya ke kalender tamu.</p>
            </TourStep>
            <TourStep section="galeri" title="Foto prewedding tampil utuh" onSee={seeSection}>
              <p className="vh-lead">Pasang sampai 15 foto, tegak atau mendatar. Tidak ada kepala yang terpotong, dan tamu bisa memperbesar fotonya.</p>
            </TourStep>
            <TourStep section="gift" title="Kado tanpa bertanya nomor rekening" onSee={seeSection}>
              <p className="vh-lead">Nomor rekening, QRIS pribadi, dan alamat kado ada di undangan. Tamu menyalinnya dengan sekali sentuh.</p>
            </TourStep>
            <TourStep section="rsvp" title="Tahu siapa yang datang sebelum hari H" onSee={seeSection}>
              <p className="vh-lead">
                Jumlah hadir dan ucapan terkumpul di dashboard kalian, bisa diunduh sebagai CSV. Coba kirim satu ucapan di demo. Tersedia di paket Pro dan Gold.
              </p>
            </TourStep>
          </div>
        </div>

        <div inert={expanded}>
          <GuestMessages
            theme={theme}
            couple={couple}
            slug={slug}
            date={date}
            onOpenFor={(name) => {
              setGuest(name);
              stage.current?.expand("cover");
            }}
          />
          <ThemeWall themes={themes} activeId={theme.id} couple={couple} priceOf={priceOf} onOpen={openTheme} />

          <section className="vh-section vh-how">
            <h2 className="vh-h2">Dari kosong sampai tersebar</h2>
            <ol>
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span aria-hidden="true">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <Pricing
            prices={prices}
            featuredPromo={featuredPromo}
            promoActive={promoActive}
            onPromoChange={setPromoActive}
            audience={audience}
            onAudienceChange={setAudience}
            theme={theme}
            goldCount={goldCount}
            liteCount={liteCount}
            hrefFor={hrefFor}
          />

          <section id="faq" className="vh-section vh-faq">
            <h2 className="vh-h2">Yang sering ditanyakan</h2>
            <div>
              {FAQS.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a(prices)}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="vh-end">
            <div className="vh-section">
              <h2>
                <span>
                  {bride} &amp; {groom},
                </span>{" "}
                kabari semua orang.
              </h2>
              <p>Undangan ini tinggal dilengkapi. Gratis sampai kalian siap menyebarnya.</p>
              <div>
                <Link href={startHref()} className="vh-btn vh-btn-pop">
                  Buat undangan gratis
                </Link>
                <button type="button" className="vh-btn vh-btn-line" onClick={() => stage.current?.expand("cover")}>
                  Buka demonya sekali lagi
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="vh-footer" inert={expanded}>
        <div className="vh-section">
          <div className="vh-footer-grid">
            <div>
              <VowliLogo tone="dark" markSize={36} />
              <p>Undangan pernikahan digital yang kalian susun sendiri.</p>
              <div className="vh-langs">
                <Link href="/sg" lang="en">
                  English (Singapore)
                </Link>
                <Link href="/my" lang="ms">
                  Bahasa Melayu
                </Link>
              </div>
            </div>
            <FooterGroup
              title="Produk"
              links={[
                { href: "/builder/demo", label: "Studio Builder" },
                { href: "/katalog", label: "Katalog tema" },
                { href: "/citra-dimas", label: "Contoh undangan" },
                { href: "/blog", label: "Blog dan tips" },
              ]}
            />
            <FooterGroup
              title="Wedding Organizer"
              links={[
                { href: "/reseller", label: "Panel partner" },
                { href: "#harga", label: "Paket kuota", onClick: () => setAudience("wo") },
              ]}
            />
            <FooterGroup
              title="Akun"
              links={[
                { href: "/dashboard", label: "Dashboard" },
                { href: "/login", label: "Masuk" },
                { href: "/register", label: "Daftar" },
              ]}
            />
          </div>
          <p className="vh-legal">
            <span>© 2026 Vowli</span>
            <Link href="/syarat-ketentuan">Syarat &amp; Ketentuan</Link>
            <Link href="/kebijakan-privasi">Kebijakan Privasi</Link>
            <Link href="/kebijakan-pengembalian">Pengembalian Dana</Link>
          </p>
        </div>
      </footer>
      <AskWhatsappButton />
    </div>
  );
}

function FooterGroup({ title, links }: { title: string; links: ReadonlyArray<{ href: string; label: string; onClick?: () => void }> }) {
  return (
    <div>
      <h2>{title}</h2>
      <ul>
        {links.map((l) => (
          <li key={l.label}>
            {l.href.startsWith("#") ? (
              <a href={l.href} onClick={l.onClick}>
                {l.label}
              </a>
            ) : (
              <Link href={l.href}>{l.label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
