"use client";

import "@/components/landing/home/home.css";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { VowliMark } from "@/components/brand/VowliLogo";
import { AskWhatsappButton } from "@/components/landing/AskWhatsappButton";
import { displayFont } from "@/components/landing/home/displayFont";
import { GuestPanels } from "@/components/landing/home/GuestPanels";
import type { LandingTheme, LandingThemeGroup } from "@/components/landing/home/landingThemes";
import { PhonePreview } from "@/components/landing/home/PhonePreview";
import { Plus, Pricing } from "@/components/landing/home/Pricing";
import { ThemePicker } from "@/components/landing/home/ThemePicker";
import { RegionSuggest } from "@/components/landing/RegionSuggest";
import { SocialProofToast } from "@/components/landing/SocialProofToast";
import { trackPixel } from "@/lib/analytics/metaPixel";
import { formatRupiah, isIsoDate } from "@/lib/format";
import { DEFAULT_PRICE_TABLE, type FeaturedPromo, type PriceTable } from "@/lib/payments/priceTable";
import { normalizeVoucherCode } from "@/lib/promo/storedVoucher";
import { TIER_LABEL } from "@/lib/tiers";
import type { InvitationTier } from "@/types/invitation";

/**
 * Halaman depan Vowli. Pengunjung menulis nama, memilih tema, lalu membuka undangannya di
 * dalam HP yang ada di layar pertama. Pilihan itu ikut terpasang di seluruh halaman.
 */

const SAMPLE_BRIDE = "Citra";
const SAMPLE_GROOM = "Dimas";

const NAV_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "#tema", label: "Tema" },
  { href: "#harga", label: "Harga" },
  { href: "#tanya", label: "Tanya jawab" },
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
      "Lite memakai tema Klasik dan menampilkan penanda kecil Vowli. Pro membuka semua tema Klasik, Bunga, dan Minimalis tanpa penanda, menambah buku tamu dan daftar hadir, video YouTube, serta unggah musik MP3. Gold berisi semua isi Pro ditambah tema adat Nusantara.",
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

interface InteractiveLandingClientProps {
  /** Harga aktif dari /admin, tab Harga. */
  prices?: PriceTable;
  /** Promo yang ditonjolkan di paket Pro (diatur di /admin, tab Harga). */
  featuredPromo?: FeaturedPromo | null;
  themes: ReadonlyArray<LandingTheme>;
  openingThemeId: string;
  /** Pilihan cepat di bawah formulir nama. */
  quickThemeIds: ReadonlyArray<string>;
  /** Tanggal contoh di undangan demo, YYYY-MM-DD. */
  openingDate: string;
}

export function InteractiveLandingClient({
  prices = DEFAULT_PRICE_TABLE,
  featuredPromo = null,
  themes,
  openingThemeId,
  quickThemeIds,
  openingDate,
}: InteractiveLandingClientProps) {
  const [themeId, setThemeId] = useState(openingThemeId);
  const [brideName, setBrideName] = useState(SAMPLE_BRIDE);
  const [groomName, setGroomName] = useState(SAMPLE_GROOM);
  const [dateValue, setDateValue] = useState(openingDate);
  const [menuOpen, setMenuOpen] = useState(false);
  const [woOpen, setWoOpen] = useState(false);
  /** Hanya satu HP yang terbuka pada satu waktu, supaya musiknya tidak bertumpuk. */
  const [openPhone, setOpenPhone] = useState<"atas" | "tema" | null>(null);

  const theme = themes.find((t) => t.id === themeId) ?? themes[0]!;
  /** Kelompok yang terbuka di daftar tema. Dimulai dari yang paling banyak pilihannya. */
  const [group, setGroup] = useState<LandingThemeGroup>("pro");
  const bride = brideName.trim() || SAMPLE_BRIDE;
  const groom = groomName.trim() || SAMPLE_GROOM;
  // Tanggal yang sedang dihapus atau diketik separuh tidak merusak undangan.
  const date = isIsoDate(dateValue) ? dateValue : openingDate;

  const [adVoucher, setAdVoucher] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    // Hanya kode di tautan yang sedang dibuka. Kode lama di browser tidak ikut dibawa,
    // supaya promo pilihan owner di admin yang dipakai.
    setAdVoucher(normalizeVoucherCode(p.get("voucher") ?? p.get("promo")));
  }, []);

  // Satu pintu masuk: daftar (bila perlu) lalu langsung ke editor undangan sendiri.
  const startHref = (forTheme: string = theme.id) => {
    const qs = new URLSearchParams({ theme: forTheme });
    // Nama dan tanggal yang sudah diisi ikut ke draf (tidak perlu mengetik ulang).
    if (bride !== SAMPLE_BRIDE || groom !== SAMPLE_GROOM) {
      qs.set("w", bride);
      qs.set("p", groom);
    }
    if (date !== openingDate) qs.set("d", date);
    const code = adVoucher ?? featuredPromo?.code;
    if (code) qs.set("voucher", code);
    return `/mulai?${qs.toString()}`;
  };
  // Tombol paket memakai tema yang sedang dicoba, atau tema pertama di paket itu.
  const hrefFor = (tier: InvitationTier) => startHref([theme, ...themes].find((t) => t.tier === tier)?.id);

  const discount = featuredPromo?.discountIdr ?? 0;
  const tierPrice = (tier: InvitationTier) =>
    tier === "lite" ? prices.LITE_IDR : tier === "gold" ? prices.GOLD_IDR : prices.PRO_IDR - discount;
  const priceLine = `Paket ${TIER_LABEL[theme.tier]}, ${formatRupiah(tierPrice(theme.tier))}${
    theme.tier === "pro" && discount > 0 ? ` dengan ${featuredPromo?.code}` : ""
  }`;

  const viewed = useRef(new Set<string>());
  function reportView(t: LandingTheme) {
    if (viewed.current.has(t.id)) return;
    viewed.current.add(t.id);
    trackPixel("ViewContent", {
      content_ids: [t.id],
      content_type: "product",
      content_name: t.name,
      value: tierPrice(t.tier),
      currency: "IDR",
    });
  }

  function pickTheme(id: string) {
    const picked = themes.find((t) => t.id === id);
    if (!picked) return;
    if (id !== theme.id) setOpenPhone(null);
    setThemeId(id);
    reportView(picked);
  }

  const closePhone = useCallback(() => setOpenPhone(null), []);
  function openAt(which: "atas" | "tema") {
    setOpenPhone(which);
    reportView(theme);
  }

  const quick = quickThemeIds.includes(theme.id) ? quickThemeIds : [theme.id, ...quickThemeIds.slice(0, -1)];
  const goldCount = themes.filter((t) => t.tier === "gold").length;
  const liteCount = themes.filter((t) => t.tier === "lite").length;
  const phone = { theme, bride, groom, date, startHref: startHref(), onClose: closePhone };

  return (
    <div className={`vk vowli-ui ${displayFont.variable}`}>
      <SocialProofToast lang="id" />
      <RegionSuggest />

      <header className="vk-header">
        <Link href="/" className="vk-logo">
          <VowliMark size={34} />
          Vowli
        </Link>
        <nav aria-label="Menu utama" className="vk-nav">
          {NAV_LINKS.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="vk-header-end">
          <Link href="/login" className="vk-login">
            Masuk
          </Link>
          <a href="#harga" className="vk-btn vk-btn-line">
            Lihat harga
          </a>
          <button
            type="button"
            className="vk-burger"
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={menuOpen}
            aria-controls="vk-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        {menuOpen && (
          <nav id="vk-menu" aria-label="Menu seluler" className="vk-menu">
            {NAV_LINKS.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>
                {n.label}
              </a>
            ))}
            <a
              href="#wo"
              onClick={() => {
                setWoOpen(true);
                setMenuOpen(false);
              }}
            >
              Untuk Wedding Organizer
            </a>
            <Link href="/login">Masuk</Link>
          </nav>
        )}
      </header>

      <main>
        <section className="vk-hero">
          <div className="vk-top">
            <h1>
              <span>Siap-siap ditanya,</span> <span>“Bikin di mana?”</span>
            </h1>
            <p>Coba undangan online kalian di sini. Tulis nama, pilih tema, lalu buka hasilnya.</p>
          </div>

          <div className="vk-form">
            <label>
              Mempelai wanita
              <input type="text" value={brideName} placeholder={SAMPLE_BRIDE} maxLength={24} autoComplete="off" enterKeyHint="done" onFocus={(e) => e.currentTarget.select()} onKeyDown={blurOnEnter} onChange={(e) => setBrideName(e.target.value)} />
            </label>
            <label>
              Mempelai pria
              <input type="text" value={groomName} placeholder={SAMPLE_GROOM} maxLength={24} autoComplete="off" enterKeyHint="done" onFocus={(e) => e.currentTarget.select()} onKeyDown={blurOnEnter} onChange={(e) => setGroomName(e.target.value)} />
            </label>
            <label>
              Tanggal acara
              <input type="date" value={dateValue} onChange={(e) => setDateValue(e.target.value)} />
            </label>
          </div>

          <div id="coba" className="vk-stage">
            <PhonePreview {...phone} preload open={openPhone === "atas"} onOpen={() => openAt("atas")} />
          </div>

          <div className="vk-choose">
            <div>
              <strong id="vk-pilih">Tema: {theme.name}</strong>
              <a href="#tema">Lihat semua {themes.length} tema</a>
            </div>
            <div role="group" aria-labelledby="vk-pilih" className="vk-quick">
              {quick.map((id) => {
                const t = themes.find((x) => x.id === id);
                return (
                  t && (
                    <button
                      key={id}
                      type="button"
                      aria-label={t.name}
                      aria-pressed={id === theme.id}
                      onClick={() => {
                        pickTheme(id);
                        setGroup(t.group);
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/katalog/mini/${id}-240.webp`} alt="" />
                    </button>
                  )
                );
              })}
            </div>
            <div className="vk-start">
              <Link href={startHref()} className="vk-btn vk-btn-main">
                Buat undangan ini gratis
              </Link>
              <span>Bayar saat siap disebar, mulai {formatRupiah(prices.LITE_IDR)}.</span>
            </div>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="vk-photo" src="/images/demo/hero-couple.webp" width={896} height={1200} alt="Pasangan pengantin saling mendekat di taman mawar" fetchPriority="low" />
        </section>

        <GuestPanels theme={theme} bride={bride} groom={groom} date={date} />

        <ThemePicker themes={themes} theme={theme} bride={bride} groom={groom} group={group} onGroup={setGroup} onPick={pickTheme}>
          <PhonePreview {...phone} open={openPhone === "tema"} onOpen={() => openAt("tema")} />
          <h3>{theme.name}</h3>
          <p>{priceLine}</p>
          <Link href={startHref()} className="vk-btn vk-btn-main">
            Pakai tema ini
          </Link>
        </ThemePicker>

        <Pricing
          prices={prices}
          featuredPromo={featuredPromo}
          themeCount={themes.length}
          goldCount={goldCount}
          liteCount={liteCount}
          hrefFor={hrefFor}
          woOpen={woOpen}
          onWoToggle={setWoOpen}
        />

        <section id="tanya" className="vk-section vk-faq">
          <h2 className="vk-h2">Yang sering ditanyakan</h2>
          <div>
            {FAQS.map((f) => (
              <details key={f.q} name="tanya">
                <summary>
                  {f.q}
                  <Plus />
                </summary>
                <p>{f.a(prices)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="vk-end">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/demo/rings-bouquet.webp" width={800} height={800} alt="Tangan kedua mempelai dengan cincin di atas buket" loading="lazy" />
          <div>
            <h2 className="vk-h2">
              Undangan {bride} dan {groom} tinggal dilanjutkan
            </h2>
            <p>Lengkapi acara, foto, dan musiknya. Belum perlu membayar.</p>
            <Link href={startHref()} className="vk-btn vk-btn-white">
              Lanjutkan undangan ini
            </Link>
          </div>
        </section>
      </main>

      <footer className="vk-footer">
        <div>
          <div className="vk-footer-grid">
            <div>
              <span className="vk-logo">
                <VowliMark size={30} tone="dark" />
                Vowli
              </span>
              <p>Undangan pernikahan digital yang kalian susun sendiri.</p>
              <div className="vk-langs">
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
                { href: "#wo", label: "Paket kuota", onClick: () => setWoOpen(true) },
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
          <p className="vk-legal">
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

function blurOnEnter(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key === "Enter") e.currentTarget.blur();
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
