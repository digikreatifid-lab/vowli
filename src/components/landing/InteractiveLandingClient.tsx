"use client";

import "@/components/landing/home/home.css";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AskWhatsappButton } from "@/components/landing/AskWhatsappButton";
import { isIsoDate } from "@/components/landing/home/demoProtocol";
import { displayFont } from "@/components/landing/home/displayFont";
import { GuestMessages } from "@/components/landing/home/GuestMessages";
import { Journey, type JourneyHandle, type Scene, type StoryStep } from "@/components/landing/home/Journey";
import type { LandingTheme, LandingThemeGroup } from "@/components/landing/home/landingThemes";
import { Pricing, type Audience } from "@/components/landing/home/Pricing";
import { shrinkPhoto } from "@/components/landing/home/shrinkPhoto";
import { ThemeIndex } from "@/components/landing/home/ThemeIndex";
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
 * Halaman depan Vowli. Sampul semua tema terbuka seperti kipas; saat halaman digulir kipas
 * terlipat dan tersisa satu undangan sungguhan yang menemani penjelasan tiap bagiannya.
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

/** Kolom nama: lebarnya mengikuti huruf yang diketik. */
function NameField({
  label,
  value,
  sample,
  onChange,
}: {
  label: string;
  value: string;
  sample: string;
  onChange: (v: string) => void;
}) {
  return (
    <span className="vh-name">
      <span aria-hidden="true">{value || sample}</span>
      <input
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
  const [journeyScene, setScene] = useState<Scene>("hero");
  const [atEnd, setAtEnd] = useState(false);
  const scene: Scene = atEnd ? "story" : journeyScene;
  const endRef = useRef<HTMLElement>(null);
  const stage = useRef<JourneyHandle>(null);

  const [adVoucher, setAdVoucher] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    // Hanya kode di tautan yang sedang dibuka. Kode lama di browser tidak ikut dibawa,
    // supaya promo pilihan owner di admin yang dipakai.
    setAdVoucher(normalizeVoucherCode(p.get("voucher") ?? p.get("promo")));
  }, []);

  // Kepala halaman ikut gelap saat melewati bagian penutup.
  useEffect(() => {
    const end = endRef.current;
    if (!end) return;
    const io = new IntersectionObserver(([e]) => setAtEnd(Boolean(e && (e.isIntersecting || e.boundingClientRect.top < 0))), {
      rootMargin: "-40px 0px -100% 0px",
    });
    io.observe(end);
    return () => io.disconnect();
  }, []);

  const theme = themes.find((t) => t.id === themeId) ?? themes[0]!;
  const bride = brideName.trim() || SAMPLE_BRIDE;
  const groom = groomName.trim() || SAMPLE_GROOM;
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
      stage.current?.go("galeri");
    } catch {
      setPhotoError("Foto ini tidak bisa dibuka. Coba pakai file JPG atau PNG.");
    }
  }

  const steps: ReadonlyArray<StoryStep> = [
    {
      section: "cover",
      label: "Sampul",
      title: "Tamu disambut dengan namanya",
      body: "Nama di sampul berganti untuk setiap tamu. Begitu dibuka, lagu pilihan kalian ikut berputar.",
      action: (
        <label className="vh-ask">
          <span>Nama tamu</span>
          <input type="text" className="vh-field" value={guest} maxLength={40} autoComplete="off" enterKeyHint="done" onChange={(e) => setGuest(e.target.value)} />
        </label>
      ),
    },
    {
      section: "acara",
      label: "Acara",
      title: "Jam, tempat, dan peta di satu layar",
      body: "Satu ketukan membuka Google Maps atau menyimpan tanggalnya ke kalender tamu.",
      action: (
        <label className="vh-btn vh-btn-ghost vh-date">
          <span>Ganti tanggal {formatIndonesianDateLong(date).replace(/^\S+ /, "")}</span>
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
      ),
    },
    {
      section: "galeri",
      label: "Galeri",
      title: "Foto kalian tampil utuh",
      body: "Sampai 15 foto, tegak atau mendatar, tanpa kepala yang terpotong. Tamu bisa memperbesarnya.",
      action: (
        <div>
          <label className="vh-btn vh-btn-ghost">
            {photo ? "Ganti foto" : "Pasang foto kalian"}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
          </label>
          <small role={photoError ? "alert" : undefined}>{photoError ?? "Foto hanya tampil di layar ini, tidak diunggah."}</small>
        </div>
      ),
    },
    {
      section: "gift",
      label: "Kado",
      title: "Kado tanpa bertanya nomor rekening",
      body: "Rekening, QRIS pribadi, dan alamat kado sudah ada di undangan. Tamu menyalinnya dengan sekali sentuh.",
      action: (
        <button type="button" className="vh-btn vh-btn-ghost" onClick={() => stage.current?.expand("gift")}>
          Coba salin nomornya
        </button>
      ),
    },
    {
      section: "rsvp",
      label: "RSVP",
      title: "Tahu siapa yang datang sebelum hari H",
      body: "Jumlah hadir dan ucapan terkumpul di dashboard kalian. Tersedia di paket Pro dan Gold.",
      action: (
        <button type="button" className="vh-btn vh-btn-ghost" onClick={() => stage.current?.expand("rsvp")}>
          Coba kirim ucapan
        </button>
      ),
    },
  ];

  const goldCount = themes.filter((t) => t.tier === "gold").length;
  const liteCount = themes.filter((t) => t.tier === "lite").length;

  return (
    <div className={`vh vowli-ui ${displayFont.variable}`} data-scene={scene}>
      <SocialProofToast lang="id" />
      <RegionSuggest />

      <header className="vh-header" data-open={menuOpen} inert={expanded}>
        <Link href="/" aria-label="Vowli, beranda">
          <VowliLogo markSize={34} tone={scene === "story" && !menuOpen ? "dark" : "light"} />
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
        <Journey
          ref={stage}
          themes={themes}
          theme={theme}
          demo={{ themeId: theme.id, bride, groom, date, guest, photoUrl: photo?.url ?? null }}
          steps={steps}
          packageLine={packageLine}
          startHref={startHref()}
          onPick={setThemeId}
          onStep={step}
          onScene={setScene}
          onExpandedChange={setExpanded}
        >
          <h1>
            <span>Siap-siap ditanya,</span> <span>“Bikin di mana?”</span>
          </h1>
          <p>Undangan pernikahan digital. Tulis nama kalian, geser sampulnya, lalu buka di sini.</p>
          <div className="vh-names" style={{ "--len": bride.length + groom.length + 3 } as CSSProperties}>
            <span>
              <NameField label="Nama panggilan mempelai wanita" value={brideName} sample={SAMPLE_BRIDE} onChange={setBrideName} />
              <span className="vh-amp">&amp;</span>
              <NameField label="Nama panggilan mempelai pria" value={groomName} sample={SAMPLE_GROOM} onChange={setGroomName} />
            </span>
            <Link href={startHref()} className="vh-btn vh-btn-main">
              Buat undangan gratis
            </Link>
          </div>
        </Journey>

        <div inert={expanded}>
          <ThemeIndex themes={themes} bride={bride} groom={groom} priceOf={priceOf} onOpen={openTheme} />
          <GuestMessages
            theme={theme}
            bride={bride}
            groom={groom}
            slug={slug}
            date={date}
            onOpenFor={(name) => {
              setGuest(name);
              stage.current?.expand("cover");
            }}
          />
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
                <details key={f.q} name="faq">
                  <summary>{f.q}</summary>
                  <p>{f.a(prices)}</p>
                </details>
              ))}
            </div>
          </section>

          <section ref={endRef} className="vh-end">
            <h2>
              <span>
                {bride} &amp; {groom},
              </span>{" "}
              kabari semua orang.
            </h2>
            <Link href={startHref()} className="vh-btn vh-btn-pale">
              Buat undangan gratis
            </Link>
          </section>
        </div>
      </main>

      <footer className="vh-footer" inert={expanded}>
        <div className="vh-footer-in">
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
