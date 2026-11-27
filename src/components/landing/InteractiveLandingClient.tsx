"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  Heart,
  MapPin,
  Music2,
  QrCode,
  RefreshCw,
  Send,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { EnvelopeShowcaseStage } from "@/components/landing/EnvelopeShowcaseStage";
import { MEDIA_LIMITS, WA_PRESETS } from "@/lib/constants";
import {
  DEFAULT_PRICE_TABLE,
  type FeaturedPromo,
  type PriceTable,
} from "@/lib/payments/priceTable";
import { buildWhatsAppBroadcastMessage, formatRupiah } from "@/lib/format";
import { sanitizeSlug } from "@/lib/validators";
import { THEME_LIST } from "@/themes/registry";
import type { WaPresetId } from "@/types/invitation";

const COUPLE_SAMPLES: ReadonlyArray<{ bride: string; groom: string }> = [
  { bride: "Citra", groom: "Dimas" },
  { bride: "Nadia", groom: "Raka" },
  { bride: "Alya", groom: "Keenan" },
];

/** Tema berlatar terang: teks gelap di atas ilustrasi. */
const LIGHT_THEME_IDS: ReadonlySet<string> = new Set(["seraphine", "jardin-ivoire", "serenade-lotus", "sylvan-mist", "lumiere-royale", "celestia-frost", "amethyst-dusk", "terra-relief", "autumn-mist", "zen-harmony"]);

const THEME_CARD_META: Readonly<
  Record<
    string,
    {
      pillBg: string;
      pillText: string;
      cardAccentBg: string;
      sceneBg?: string;
      archBorder?: string;
      photo: string;
      dateLabel: string;
      venue: string;
      tagline: string;
    }
  >
> = {
  "moon-navy": {
    pillBg: "#D7BB83",
    pillText: "#141746",
    cardAccentBg: "#21244F",
    sceneBg: "/images/demo/moon-navy-scene.webp",
    archBorder: "3px solid #D7BB83",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "14 Februari 2027",
    venue: "The Dharmawangsa · Jakarta",
    tagline: "Celestial Moon & Waterfall",
  },
  "midnight-emerald": {
    pillBg: "#D7BB83",
    pillText: "#031311",
    cardAccentBg: "#0E4440",
    sceneBg: "/images/demo/midnight-emerald-scene.webp",
    archBorder: "3px solid #D7BB83",
    photo: "/images/demo/veil-moment.webp",
    dateLabel: "21 Februari 2027",
    venue: "Plataran Hutan Kota · Senayan",
    tagline: "Mystic Forest & Gold Cameo",
  },
  seraphine: {
    pillBg: "#4B587A",
    pillText: "#FFFFFF",
    cardAccentBg: "#EEF1FA",
    sceneBg: "/images/demo/seraphine-toile-scene.webp",
    archBorder: "4px double #4B587A",
    photo: "/images/demo/bride-portrait.webp",
    dateLabel: "18 April 2027",
    venue: "Raffles Hotel · Jakarta",
    tagline: "Toile de Jouy Fairytale",
  },
  "jardin-ivoire": {
    pillBg: "#5E4D3B",
    pillText: "#FFFFFF",
    cardAccentBg: "#F4EDE2",
    sceneBg: "/themes/jardin-ivoire/scene.webp",
    archBorder: "4px double #CFA55B",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "12 Juni 2027",
    venue: "Kebun Raya Bogor · Bogor",
    tagline: "Jardin Français & Ivory Silk",
  },
  "serenade-lotus": {
    pillBg: "#2E6F7E",
    pillText: "#FFFFFF",
    cardAccentBg: "#EFE8F3",
    sceneBg: "/themes/serenade-lotus/scene.webp",
    archBorder: "4px double #D4A857",
    photo: "/images/demo/veil-moment.webp",
    dateLabel: "20 Juli 2027",
    venue: "Taman Teratai · Bandung",
    tagline: "Lotus Pavilion & Lavender Blossom",
  },
  "sylvan-mist": {
    pillBg: "#244F44",
    pillText: "#FFFFFF",
    cardAccentBg: "#E8EFE9",
    sceneBg: "/themes/sylvan-mist/scene.webp",
    archBorder: "4px double #C8A055",
    photo: "/images/demo/bride-portrait.webp",
    dateLabel: "9 Agustus 2027",
    venue: "Hutan Pinus Gunung Pancar · Bogor",
    tagline: "Misty Pine Forest & Peacock",
  },
  "lumiere-royale": {
    pillBg: "#5A4130",
    pillText: "#FFFFFF",
    cardAccentBg: "#F2EAE0",
    sceneBg: "/themes/lumiere-royale/scene.webp",
    archBorder: "4px double #C99E4E",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "18 September 2027",
    venue: "Grand Ballroom · Jakarta",
    tagline: "Crystal Ballroom & Dusty Rose",
  },
  "celestia-frost": {
    pillBg: "#34496E",
    pillText: "#FFFFFF",
    cardAccentBg: "#E9EEF7",
    sceneBg: "/themes/celestia-frost/scene.webp",
    archBorder: "4px double #A9C2E3",
    photo: "/images/demo/bride-portrait.webp",
    dateLabel: "12 Desember 2027",
    venue: "Crystal Garden · Bandung",
    tagline: "Winter Crystal Garden & Snowfall",
  },
  "amethyst-dusk": {
    pillBg: "#3E2A5C",
    pillText: "#FFFFFF",
    cardAccentBg: "#EDE4F5",
    sceneBg: "/themes/amethyst-dusk/scene.webp",
    archBorder: "4px double #B79BD6",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "20 Juni 2027",
    venue: "Taman Senja · Lembang",
    tagline: "Wisteria Dusk & Floating Lanterns",
  },
  "nocturne-royal": {
    pillBg: "#E8C170",
    pillText: "#0F172E",
    cardAccentBg: "#16213F",
    sceneBg: "/themes/nocturne-royal/scene.webp",
    archBorder: "4px double #C9A35A",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "31 Desember 2027",
    venue: "Moonlit Terrace · Danau Toba",
    tagline: "Midnight Moon & Shooting Stars",
  },
  "borealis-vow": {
    pillBg: "#52E0B5",
    pillText: "#0B132B",
    cardAccentBg: "#111C3B",
    sceneBg: "/themes/borealis-vow/scene.webp",
    archBorder: "4px double #C9B27A",
    photo: "/images/demo/bride-portrait.webp",
    dateLabel: "14 Februari 2028",
    venue: "Glass Pavilion · Lake Side",
    tagline: "Northern Lights & Frozen Lake",
  },
  "blue-moon": {
    pillBg: "#1E60D5",
    pillText: "#FFFFFF",
    cardAccentBg: "#0B1C48",
    sceneBg: "/themes/blue-moon/scene.webp",
    archBorder: "4px double #8FB8F0",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "8 Agustus 2028",
    venue: "Moonlight Lakeside · Bandung",
    tagline: "Blue Moon & Glowing Butterflies",
  },
  "terra-relief": {
    pillBg: "#4A3D30",
    pillText: "#FFFFFF",
    cardAccentBg: "#EBE3D6",
    sceneBg: "/themes/terra-relief/scene.webp",
    archBorder: "4px double #B5A48B",
    photo: "/images/demo/bride-portrait.webp",
    dateLabel: "3 Maret 2028",
    venue: "Zen Garden · Ubud",
    tagline: "Plaster Relief & Falling Blossoms",
  },
  "autumn-mist": {
    pillBg: "#A83B2D",
    pillText: "#FFFFFF",
    cardAccentBg: "#EDE4D4",
    sceneBg: "/themes/autumn-mist/scene.webp",
    archBorder: "4px double #C89B54",
    photo: "/images/demo/bride-portrait.webp",
    dateLabel: "18 Oktober 2028",
    venue: "Lakeside Pavilion · Kyoto",
    tagline: "Falling Maple & Morning Mist",
  },
  "zen-harmony": {
    pillBg: "#5A5066",
    pillText: "#FFFFFF",
    cardAccentBg: "#EEE8EE",
    sceneBg: "/themes/zen-harmony/scene.webp",
    archBorder: "4px double #C8BBD4",
    photo: "/images/demo/bride-portrait.webp",
    dateLabel: "9 April 2028",
    venue: "Koi Pond Garden · Bogor",
    tagline: "Plum Blossoms & Golden Light",
  },
};

const MARQUEE_ITEMS: ReadonlyArray<string> = [
  "GRATIS COBA SAMPAI COCOK",
  "BEBAS REVISI TANPA ANTRE ADMIN",
  "200 NAMA TAMU WA BERES 1 MENIT",
  "MULUS 60FPS DI WHATSAPP",
  `${MEDIA_LIMITS.MAX_GALLERY_PHOTOS} FOTO WEBP + VIDEO SHORTS`,
  "AMPLOP DIGITAL 3D TILT",
  "AKTIF OTOMATIS 365 HARI",
];

function VowliBrandEmblem() {
  return (
    <span className="w-9 h-9 rounded-xl bg-[#142F32] text-[#F7D969] flex items-center justify-center shadow-xs shrink-0">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="9.5" cy="12" r="5.5" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="14.5" cy="12" r="5.5" stroke="#FF8B6A" strokeWidth="2.2" />
      </svg>
    </span>
  );
}

interface InteractiveLandingClientProps {
  /** Harga aktif dari /admin → Harga. */
  prices?: PriceTable;
  /** Promo yang ditonjolkan di kartu Pro (diatur di /admin → Harga). */
  featuredPromo?: FeaturedPromo | null;
}

export function InteractiveLandingClient({
  prices = DEFAULT_PRICE_TABLE,
  featuredPromo = null,
}: InteractiveLandingClientProps = {}) {
  // 1. Dual Couple Input di Hero (sinkron langsung ke 3D Card, Ponsel, & Chat WA)
  const [brideName, setBrideName] = useState("Citra");
  const [groomName, setGroomName] = useState("Dimas");

  // 2. Seksi Apricot Blush: Interactive Phone Studio
  const [activeThemeId, setActiveThemeId] = useState("moon-navy");
  const [phoneOpened, setPhoneOpened] = useState(false);
  const collageRef = useRef<HTMLDivElement | null>(null);

  // 3. Seksi Mulberry: Generator WhatsApp & Simulasi QRIS
  const [waPreset, setWaPreset] = useState<WaPresetId>("santai");
  const [copiedWa, setCopiedWa] = useState(false);
  const [qrisState, setQrisState] = useState<"idle" | "verifying" | "active">("active");

  // 4. Seksi Bento: 3D Bank Tilt & QR Check-in
  const bankCardRef = useRef<HTMLDivElement | null>(null);
  const [copiedBank, setCopiedBank] = useState(false);
  const [qrCheckedIn, setQrCheckedIn] = useState(false);

  // 5. Seksi Harga: B2C vs WO + Kalkulator Promo
  const [audience, setAudience] = useState<"b2c" | "wo">("b2c");
  const [promoActive, setPromoActive] = useState(true);
  const [qrAddonActive, setQrAddonActive] = useState(false);

  const cleanBride = brideName.trim() || "Citra";
  const cleanGroom = groomName.trim() || "Dimas";
  const coupleTitle = `${cleanBride} & ${cleanGroom}`;
  const liveSlug = useMemo(
    () => sanitizeSlug(`${cleanBride}-${cleanGroom}`) || "citra-dimas",
    [cleanBride, cleanGroom],
  );

  const activeTheme = useMemo(
    () => THEME_LIST.find((t) => t.id === activeThemeId) ?? THEME_LIST[0]!,
    [activeThemeId],
  );
  const activeMeta = THEME_CARD_META[activeTheme.id] ?? THEME_CARD_META["moon-navy"]!;
  const flagshipThemes = useMemo(() => THEME_LIST.slice(0, 3), []);
  const companionThemes = useMemo(() => THEME_LIST.slice(3), []);

  const liveWaMessage = useMemo(
    () =>
      buildWhatsAppBroadcastMessage({
        templateBody: WA_PRESETS[waPreset],
        guestName: "Bapak Hendra & Keluarga",
        coupleTitle,
        heroDateIso: "2027-02-14",
        baseUrl: "https://vowli.art",
        slug: liveSlug,
      }),
    [coupleTitle, liveSlug, waPreset],
  );

  const promoDiscountIdr = featuredPromo && promoActive ? featuredPromo.discountIdr : 0;
  const proTotalIdr =
    prices.PRO_IDR - promoDiscountIdr + (qrAddonActive ? prices.ORDER_BUMP_QR_IDR : 0);

  function handleCollageMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = collageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    el.style.transform = `perspective(1100px) rotateX(${(-ny * 10).toFixed(1)}deg) rotateY(${(nx * 10).toFixed(1)}deg)`;
  }

  function handleCollageLeave() {
    if (!collageRef.current) return;
    collageRef.current.style.transform = "perspective(1100px) rotateX(0deg) rotateY(0deg)";
  }

  function handleBankMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = bankCardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-ny * 14).toFixed(1)}deg) rotateY(${(nx * 14).toFixed(1)}deg)`;
    el.style.setProperty("--sheen", `${((nx + 0.5) * 100).toFixed(0)}%`);
  }

  function handleBankLeave() {
    if (!bankCardRef.current) return;
    bankCardRef.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  }

  function runQrisDemo() {
    setQrisState("idle");
    window.setTimeout(() => setQrisState("verifying"), 350);
    window.setTimeout(() => setQrisState("active"), 1100);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#142F32] selection:bg-[#F7D969] selection:text-[#142F32]">
      {/* ================================================================
          WORLD 1: DEEP PEACOCK CYPRESS (#142F32) + CHAMPAGNE BUTTER (#F7D969)
         ================================================================ */}
      <div className="bg-[#142F32] text-white">
        {/* Navbar Kapsul Hangat Khas Vowli */}
        <div className="sticky top-4 z-50 px-4 sm:px-8 pt-4">
          <header className="max-w-6xl mx-auto h-17 px-4 sm:px-6 rounded-2xl bg-[#FFFDF9]/96 backdrop-blur-md text-[#142F32] shadow-[0_16px_44px_rgba(10,25,27,0.24)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-6">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <VowliBrandEmblem />
                <span className="text-xl font-extrabold tracking-tight text-[#142F32]">Vowli</span>
              </Link>

              <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold text-[#142F32]/80">
                {[
                  { href: "#edit-mudah", label: "Bebas Revisi" },
                  { href: "#sebar-wa", label: "Sebar Tamu WA" },
                  { href: "#fitur-resepsi", label: "Amplop & RSVP" },
                  { href: "#koleksi-tema", label: "Koleksi Tema" },
                  { href: "#paket-harga", label: "Harga & WO" },
                ].map((nav) => (
                  <a
                    key={nav.href}
                    href={nav.href}
                    className="px-3.5 py-2 rounded-xl hover:bg-[#F2ECE1] hover:text-[#142F32] transition"
                  >
                    {nav.label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/citra-dimas?to=Keluarga+Besar+Hendra"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F2ECE1] hover:bg-[#E7DEC9] text-xs sm:text-sm font-bold text-[#142F32] transition"
              >
                <span>Contoh Live</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                href="/builder/demo"
                className="px-5 py-2.5 rounded-xl bg-[#FF8B6A] hover:bg-[#FF9D80] text-[#142F32] text-xs sm:text-sm font-extrabold transition shadow-xs"
              >
                Coba Gratis
              </Link>
            </div>
          </header>
        </div>

        {/* Hero Section: Risk-Reversal High-Closing Copywriting + 3D Stage */}
        <section className="max-w-6xl mx-auto px-5 pt-12 pb-18 sm:pt-16 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-[#F7D969]">
              <span className="w-2 h-2 rounded-full bg-[#FF8B6A]" />
              <span>Susun Dulu Gratis · Baru Bayar Saat Sudah Sreg</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-[3.95rem] font-extrabold tracking-[-0.035em] leading-[1.02] text-[#F7D969]">
              Buat Undangan Pernikahan Sendiri,{" "}
              <span className="text-[#FFFDF9]">Siap Sebar dalam 5 Menit.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#D9EAE8] font-medium leading-relaxed max-w-xl">
              Pilih tema interaktif, isi data mempelai langsung dari HP, dan lihat pratinjaunya
              seketika. Coba gratis sampai pas—bayar lewat QRIS saat siap mengaktifkan masa
              berlaku 1 tahun, generator pesan WhatsApp otomatis, dan buku tamu digital.
            </p>

            {/* Bespoke Dual-Name Couple Studio Widget */}
            <div className="rounded-3xl bg-[#FFFDF9] text-[#142F32] p-4 sm:p-5 shadow-2xl space-y-3 max-w-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-[#142F32]">
                  Coba ketik nama panggilan kalian:
                </span>
                <div className="flex items-center gap-1.5">
                  {COUPLE_SAMPLES.map((pair) => (
                    <button
                      key={pair.bride}
                      type="button"
                      onClick={() => {
                        setBrideName(pair.bride);
                        setGroomName(pair.groom);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F2ECE1] hover:bg-[#E6DEC8] text-[11px] font-bold text-[#142F32] transition cursor-pointer"
                    >
                      {pair.bride} &amp; {pair.groom}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <input
                  type="text"
                  maxLength={14}
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  placeholder="Nama Wanita"
                  aria-label="Nama panggilan wanita"
                  className="sm:col-span-4 rounded-xl bg-[#F4F1EA] border border-[#DFD8C8] px-3.5 py-3 text-sm font-extrabold text-[#142F32] focus:outline-none focus:border-[#142F32]"
                />
                <div className="sm:col-span-1 flex justify-center text-[#FF8B6A]">
                  <Heart className="w-4 h-4 fill-current" />
                </div>
                <input
                  type="text"
                  maxLength={14}
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  placeholder="Nama Pria"
                  aria-label="Nama panggilan pria"
                  className="sm:col-span-4 rounded-xl bg-[#F4F1EA] border border-[#DFD8C8] px-3.5 py-3 text-sm font-extrabold text-[#142F32] focus:outline-none focus:border-[#142F32]"
                />
                <Link
                  href="/builder/demo"
                  className="sm:col-span-3 py-3 px-4 rounded-xl bg-[#FF8B6A] hover:bg-[#FF9D80] text-[#142F32] text-xs sm:text-sm font-extrabold text-center transition shadow-sm"
                >
                  Buat Gratis →
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#4E6668] font-semibold">
                <span className="font-mono-tabular">
                  Link milikmu: <strong className="text-[#142F32]">vowli.art/{liveSlug}</strong>
                </span>
                <span>✓ Tanpa kartu kredit · ✓ Langsung bisa dicek keluarga</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <EnvelopeShowcaseStage
              brideName={cleanBride}
              groomName={cleanGroom}
              slugPreview={liveSlug}
            />
          </div>
        </section>
      </div>

      {/* ================================================================
          KINETIC CHAMPAGNE BUTTER MARQUEE (#F7D969)
         ================================================================ */}
      <div className="bg-[#F7D969] text-[#142F32] py-3.5 overflow-hidden border-y border-[#142F32]/12">
        <div className="vowli-marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 pr-8">
              {MARQUEE_ITEMS.map((txt) => (
                <span
                  key={`${dup}-${txt}`}
                  className="inline-flex items-center gap-3 text-xs sm:text-sm font-extrabold tracking-wide uppercase"
                >
                  <span>{txt}</span>
                  <span className="w-2 h-2 rounded-full bg-[#FF8B6A]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <main className="flex-1">
        {/* ================================================================
            WORLD 2: WARM APRICOT BLUSH (#FCE4D8) + DEEP MULBERRY (#3D1A26)
           ================================================================ */}
        <section id="edit-mudah" className="bg-[#FCE4D8] text-[#3D1A26] py-20 sm:py-28">
          <div className="max-w-6xl mx-auto px-5 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Kiri: Kolase Ponsel 3D Multi-Layer Interaktif */}
            <div className="lg:col-span-6 flex flex-col items-center">
              <div
                ref={collageRef}
                onPointerMove={handleCollageMove}
                onPointerLeave={handleCollageLeave}
                className="relative w-full max-w-[420px] py-4 flex justify-center transition-transform duration-200 ease-out"
              >
                <div className="hidden sm:flex absolute left-0 top-10 z-20 items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#142F32] text-[#F7D969] shadow-xl -rotate-6">
                  <Music2 className="w-4 h-4 shrink-0" />
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-extrabold">Musik Otomatis</div>
                    <div className="text-[10px] text-white/80">Cukup tempel Link YouTube</div>
                  </div>
                </div>

                <div className="hidden sm:flex absolute right-0 bottom-14 z-20 items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#3D1A26] text-[#FCE4D8] shadow-xl rotate-6">
                  <MapPin className="w-4 h-4 text-[#FF8B6A] shrink-0" />
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-extrabold">Titik Maps Presisi</div>
                    <div className="text-[10px] opacity-85">WIB · WITA · WIT</div>
                  </div>
                </div>

                <div
                  className="relative w-[274px] h-[452px] rounded-[2.75rem] border-[8px] border-[#251118] shadow-[0_30px_70px_-15px_rgba(61,26,38,0.38)] overflow-hidden transition-colors duration-300"
                  style={{
                    backgroundColor: activeTheme.palettePreview.bg,
                    color: activeTheme.palettePreview.ink,
                  }}
                >
                  {activeMeta.sceneBg && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeMeta.sceneBg}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-55"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        LIGHT_THEME_IDS.has(activeTheme.id)
                          ? "linear-gradient(180deg, rgba(251,248,250,0.45) 0%, rgba(251,248,250,0.88) 100%)"
                          : activeMeta.sceneBg
                            ? `linear-gradient(180deg, rgba(0,0,0,0.22) 0%, ${activeTheme.palettePreview.bg} 92%)`
                            : "none",
                    }}
                  />

                  <div className="relative z-10 w-24 h-4 bg-[#251118] rounded-b-xl mx-auto" />

                  {!phoneOpened ? (
                    <div className="relative z-10 px-5 pt-4 pb-6 h-[calc(100%-16px)] flex flex-col justify-between text-center">
                      <div className="space-y-2">
                        <div
                          className="font-script text-2xl leading-none"
                          style={{
                            color:
                              LIGHT_THEME_IDS.has(activeTheme.id)
                                ? "#B69050"
                                : activeMeta.sceneBg
                                  ? "#F3DFB5"
                                  : activeTheme.palettePreview.accent,
                          }}
                        >
                          The Wedding of
                        </div>

                        <div
                          className="w-32 h-42 mx-auto p-1.5 rounded-full shadow-md overflow-hidden bg-white/15"
                          style={{
                            border: activeMeta.archBorder ?? `2px solid ${activeMeta.pillBg}`,
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={activeMeta.photo}
                            alt={coupleTitle}
                            className="w-full h-full object-cover rounded-full"
                          />
                        </div>

                        <div className="font-editorial text-3xl font-bold leading-none pt-1">
                          {coupleTitle}
                        </div>
                        <div className="text-[11px] font-semibold opacity-80">
                          {activeMeta.dateLabel}
                        </div>
                      </div>

                      <div
                        className="rounded-2xl p-3.5 space-y-2 shadow-md backdrop-blur-xs"
                        style={{
                          backgroundColor:
                            activeTheme.id === "moon-navy" || activeTheme.id === "midnight-emerald"
                              ? "rgba(0,0,0,0.42)"
                              : activeTheme.palettePreview.surface,
                          color: activeTheme.palettePreview.ink,
                          border:
                            LIGHT_THEME_IDS.has(activeTheme.id)
                              ? "2px double #4B587A"
                              : "1px solid rgba(215,187,131,0.35)",
                        }}
                      >
                        <div className="text-[10px] opacity-75">Kepada Yth.</div>
                        <div className="text-xs font-extrabold">Bapak Hendra &amp; Keluarga</div>
                        <button
                          type="button"
                          onClick={() => setPhoneOpened(true)}
                          className="w-full py-2 rounded-full text-[11px] font-extrabold transition cursor-pointer"
                          style={{
                            background:
                              LIGHT_THEME_IDS.has(activeTheme.id)
                                ? "linear-gradient(135deg, #8094C9 0%, #E4B9C9 100%)"
                                : activeMeta.sceneBg
                                  ? "linear-gradient(90deg, #D7BB83 0%, #A38C5E 100%)"
                                  : activeMeta.pillBg,
                            color: "#FFFFFF",
                          }}
                        >
                          Buka Undangan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-10 px-5 pt-4 pb-5 h-[calc(100%-16px)] flex flex-col justify-between text-center">
                      <div className="flex items-center justify-between text-[10px] font-bold">
                        <span>♪ Musik Menyala</span>
                        <button
                          type="button"
                          onClick={() => setPhoneOpened(false)}
                          className="underline cursor-pointer"
                        >
                          Tutup Sampul
                        </button>
                      </div>

                      <div className="space-y-3">
                        <div className="font-script text-3xl leading-none">{coupleTitle}</div>
                        <div className="grid grid-cols-4 gap-1.5 tabular-nums">
                          {[
                            { k: "Hari", v: "82" },
                            { k: "Jam", v: "14" },
                            { k: "Mnt", v: "28" },
                            { k: "Dtk", v: "09" },
                          ].map((u) => (
                            <div
                              key={u.k}
                              className="rounded-xl py-2 shadow-2xs"
                              style={{
                                backgroundColor:
                                  LIGHT_THEME_IDS.has(activeTheme.id) ? "#FFFFFF" : "#B99A5C",
                                color:
                                  LIGHT_THEME_IDS.has(activeTheme.id) ? "#5C3E2A" : "#FFFFFF",
                              }}
                            >
                              <div className="text-xs font-extrabold">{u.v}</div>
                              <div className="text-[8px] font-semibold opacity-85">{u.k}</div>
                            </div>
                          ))}
                        </div>

                        <div
                          className="rounded-2xl p-3 text-center space-y-1 shadow-sm"
                          style={{
                            backgroundColor:
                              activeTheme.id === "midnight-emerald"
                                ? "rgba(6,59,55,0.88)"
                                : "rgba(255,252,243,0.92)",
                            color:
                              activeTheme.id === "midnight-emerald" ? "#FFFFFF" : "#21244F",
                            border: activeMeta.archBorder ?? "1px solid rgba(0,0,0,0.1)",
                          }}
                        >
                          <div className="font-script text-xl leading-none">Akad &amp; Resepsi</div>
                          <div className="text-[10px] font-bold">
                            {activeMeta.dateLabel} · 09.00 WIB
                          </div>
                          <div className="text-[10px] opacity-75">{activeMeta.venue}</div>
                        </div>
                      </div>

                      <div className="rounded-full bg-[#141746]/90 text-white py-2 px-3 flex justify-around text-[9px] font-bold">
                        <span>Mempelai</span>
                        <span>Acara</span>
                        <span>Galeri</span>
                        <span>Gift</span>
                        <span>RSVP</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2 pt-3 max-w-md">
                {flagshipThemes.map((t) => {
                  const selected = t.id === activeTheme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveThemeId(t.id)}
                      className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                        selected
                          ? "bg-[#3D1A26] text-[#FCE4D8] shadow-md"
                          : "bg-white/85 text-[#3D1A26] hover:bg-white"
                      }`}
                    >
                      ✦ {t.name}
                    </button>
                  );
                })}
                {companionThemes.slice(0, 2).map((t) => {
                  const selected = t.id === activeTheme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveThemeId(t.id)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                        selected
                          ? "bg-[#3D1A26] text-[#FCE4D8] shadow-md"
                          : "bg-white/65 text-[#3D1A26] hover:bg-white"
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kanan: High-Converting Pain-Killer Copy #1 */}
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#3D1A26]/10 text-xs font-extrabold uppercase tracking-wider">
                Kendali Penuh di Tanganmu
              </span>
              <h2 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-[-0.035em] leading-[1.02] text-[#3D1A26]">
                Salah ketik gelar orang tua atau jam akad berubah? Edit sendiri detik itu juga.
              </h2>
              <p className="text-base sm:text-lg font-medium text-[#3D1A26]/82 leading-relaxed max-w-xl">
                Tak perlu sungkan bolak-balik chat vendor hanya demi memperbaiki satu huruf. Tukar
                warna tema 3D, geser urutan nama mempelai, hingga unggah 15 foto prewedding — semua
                tersimpan otomatis dalam 2 detik.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/builder/demo"
                  className="px-8 py-4 rounded-2xl bg-[#3D1A26] hover:bg-[#522334] text-[#FCE4D8] text-sm sm:text-base font-extrabold transition shadow-lg"
                >
                  Jajal Studio 9-Tab Sekarang
                </Link>
                <Link
                  href={`/citra-dimas?theme=${encodeURIComponent(activeTheme.id)}&to=Bapak+Hendra+%26+Keluarga`}
                  className="px-6 py-4 rounded-2xl bg-white/85 hover:bg-white text-[#3D1A26] text-sm font-extrabold transition"
                >
                  Buka Layar Penuh ↗
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            WORLD 3: RICH MULBERRY ESPRESSO (#3D1A26) + PEACH CREAM (#FAD3C4)
           ================================================================ */}
        <section id="sebar-wa" className="bg-[#3D1A26] text-[#FAD3C4] py-20 sm:py-28">
          <div className="max-w-6xl mx-auto px-5 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 text-xs font-extrabold uppercase tracking-wider text-[#F7D969]">
                Hemat Waktu Sebar Undangan
              </span>
              <h2 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-[-0.035em] leading-[1.02] text-[#FAD3C4]">
                200 nama tamu beres dalam 1 menit, lengkap dengan sapaan sopan di tiap link.
              </h2>
              <p className="text-base sm:text-lg font-medium text-[#FCE9E2]/88 leading-relaxed max-w-xl">
                Tinggal tempel daftar nama dari catatan ponselmu. Vowli merangkai kalimat pengantar
                yang pantas untuk keluarga sepuh, rekan kantor, maupun sahabat dekat — tanpa lelah
                ketik ulang satu per satu.
              </p>

              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#F7D969]">
                  Klik untuk ganti gaya bahasa pengantar:
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["santai", "formal", "islami", "kristiani"] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWaPreset(preset)}
                      className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold capitalize transition cursor-pointer ${
                        waPreset === preset
                          ? "bg-[#F7D969] text-[#142F32]"
                          : "bg-white/12 text-white hover:bg-white/20"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/builder/demo?tab=8"
                  className="inline-block px-8 py-4 rounded-2xl bg-[#FF8B6A] hover:bg-[#FF9D80] text-[#142F32] text-sm sm:text-base font-extrabold transition shadow-lg"
                >
                  Coba Generator Nama Tamu
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="rounded-[2rem] bg-[#FFFDF9] text-[#142F32] p-6 sm:p-7 shadow-2xl space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                    <Send className="w-3.5 h-3.5" />
                    <span>Contoh Pesan Siap Kirim</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard?.writeText) {
                        void navigator.clipboard.writeText(liveWaMessage);
                      }
                      setCopiedWa(true);
                      window.setTimeout(() => setCopiedWa(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#142F32] text-[#F7D969] text-xs font-bold cursor-pointer"
                  >
                    {copiedWa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedWa ? "Tersalin!" : "Salin Teks"}</span>
                  </button>
                </div>

                <div className="rounded-2xl bg-[#EFF7E9] border border-[#D4E6C8] p-4 text-xs sm:text-sm text-[#142F32] leading-relaxed whitespace-pre-line max-h-48 overflow-y-auto">
                  {liveWaMessage}
                </div>
              </div>

              <div className="rounded-[2rem] bg-[#F7D969] text-[#142F32] p-6 shadow-2xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    Tanpa Tunggu Konfirmasi Manual Admin
                  </span>
                  <button
                    type="button"
                    onClick={runQrisDemo}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#142F32] text-[#FFFDF9] text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Simulasi Bayar QRIS</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono-tabular text-center">
                  <div className="rounded-2xl bg-white/75 p-3">
                    <div className="text-[10px] font-bold opacity-70">1. DRAF</div>
                    <div className="text-xs font-extrabold mt-0.5">404 Terkunci</div>
                  </div>
                  <div className="rounded-2xl bg-white/75 p-3">
                    <div className="text-[10px] font-bold opacity-70">2. QRIS</div>
                    <div className="text-xs font-extrabold mt-0.5">
                      {qrisState === "idle"
                        ? "Scan..."
                        : qrisState === "verifying"
                          ? "Verifikasi..."
                          : "84ms Lunas"}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#142F32] text-[#F7D969] p-3">
                    <div className="text-[10px] font-bold opacity-80">3. LINK</div>
                    <div className="text-xs font-extrabold mt-0.5">
                      {qrisState === "active" ? "AKTIF 1 THN" : "PENDING"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            WORLD 4: PORCELAIN LINEN (#FAF6F0) + 3 SIGNATURE POP BENTO + 4 TEMA
           ================================================================ */}
        <section id="fitur-resepsi" className="bg-[#FAF6F0] text-[#142F32] py-20 sm:py-28">
          <div className="max-w-6xl mx-auto px-5 space-y-20">
            <div className="space-y-10">
              <div className="max-w-2xl space-y-3">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[#142F32]/10 text-xs font-extrabold uppercase tracking-wider">
                  Persiapan Hari-H Lebih Tenang
                </span>
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.035em] leading-[1.02]">
                  Tamu mudah kirim tanda kasih, kamu tenang hitung porsi katering.
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Aegean Peacock Card: 3D Tilt Digital Gift */}
                <div className="lg:col-span-5 rounded-[2.25rem] bg-[#1F4E5F] text-white p-7 flex flex-col justify-between gap-6 shadow-lg">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold">
                      <CreditCard className="w-3.5 h-3.5 text-[#F7D969]" />
                      <span>Amplop Digital &amp; Alamat Kado</span>
                    </span>
                    <h3 className="text-2xl font-extrabold tracking-tight">
                      Salin nomor rekening sekali sentuh tanpa salah ketik.
                    </h3>
                    <p className="text-xs sm:text-sm text-white/80">
                      Arahkan kursor pada kartu di bawah untuk menguji efek kemiringan 3D:
                    </p>
                  </div>

                  <div
                    ref={bankCardRef}
                    onPointerMove={handleBankMove}
                    onPointerLeave={handleBankLeave}
                    style={{ ["--sheen" as string]: "50%" }}
                    className="relative rounded-3xl bg-[#0F2831] text-white p-5 border border-white/20 shadow-2xl transition-transform duration-200 ease-out overflow-hidden"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-30"
                      style={{
                        background:
                          "linear-gradient(115deg, transparent 22%, rgba(247,217,105,0.85) var(--sheen), transparent 78%)",
                      }}
                    />
                    <div className="relative space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold tracking-wider text-[#F7D969]">
                          BCA PRIORITAS
                        </span>
                        <span className="w-8 h-5 rounded-md bg-[#F7D969]" />
                      </div>
                      <div className="font-mono-tabular text-lg font-extrabold tracking-widest">
                        7140 8829 104
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-xs text-white/75 truncate">
                          a.n. {cleanBride} / {cleanGroom}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard?.writeText) {
                              void navigator.clipboard.writeText("71408829104");
                            }
                            setCopiedBank(true);
                            window.setTimeout(() => setCopiedBank(false), 1800);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-[#FF8B6A] text-[#142F32] text-xs font-extrabold cursor-pointer shrink-0"
                        >
                          {copiedBank ? "Disalin ✓" : "Salin Nomor"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Champagne Butter Card: Rekap Pax RSVP */}
                <div className="lg:col-span-4 rounded-[2.25rem] bg-[#F7D969] text-[#142F32] p-7 flex flex-col justify-between gap-6 shadow-lg">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#142F32]/10 text-xs font-extrabold">
                      <Users className="w-3.5 h-3.5" />
                      <span>Rekap Kehadiran &amp; Pax</span>
                    </span>
                    <h3 className="text-2xl font-extrabold tracking-tight">
                      Pantau jumlah tamu yang hadir secara akurat.
                    </h3>
                  </div>

                  <div className="rounded-3xl bg-[#FFFDF9] p-5 space-y-3 shadow-md tabular-nums">
                    <div className="flex items-baseline justify-between">
                      <span className="text-4xl font-extrabold tracking-tight text-[#142F32]">
                        248 Pax
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#E7F0EC] text-[#142F32] text-[11px] font-extrabold">
                        Unduh CSV
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold pt-1">
                      <div className="rounded-xl bg-[#FAF6F0] py-2">
                        <div className="text-emerald-800 font-extrabold">124</div>
                        <div className="text-[10px] opacity-70">Hadir</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF6F0] py-2">
                        <div className="text-amber-800 font-extrabold">11</div>
                        <div className="text-[10px] opacity-70">Ragu</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF6F0] py-2">
                        <div className="text-rose-800 font-extrabold">6</div>
                        <div className="text-[10px] opacity-70">Berhalangan</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sunset Coral Card: QR Check-in Meja Tamu */}
                <div className="lg:col-span-3 rounded-[2.25rem] bg-[#FF8B6A] text-[#142F32] p-7 flex flex-col justify-between gap-6 shadow-lg">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/10 text-xs font-extrabold">
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Meja Tamu Gedung</span>
                    </span>
                    <h3 className="text-2xl font-extrabold tracking-tight">
                      Scan QR tamu cepat tanpa antrean buku fisik.
                    </h3>
                  </div>

                  <div className="rounded-3xl bg-[#FFFDF9] p-4 space-y-3 text-center shadow-md">
                    <div className="font-mono-tabular text-[11px] font-bold text-[#4E6668]">
                      VOWLI:550e8400…
                    </div>
                    <div
                      className={`py-1.5 px-3 rounded-full text-xs font-extrabold ${
                        qrCheckedIn
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-[#F2ECE1] text-[#142F32]"
                      }`}
                    >
                      {qrCheckedIn ? "Hadir Tercatat ✓" : "Belum Check-in"}
                    </div>
                    <button
                      type="button"
                      onClick={() => setQrCheckedIn((v) => !v)}
                      className="w-full py-2.5 rounded-xl bg-[#142F32] text-[#F7D969] text-xs font-extrabold hover:bg-[#1E4347] transition cursor-pointer"
                    >
                      {qrCheckedIn ? "Reset Simulasi" : "Tap Simulasi Scan"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Koleksi Tema Utama (3 Flagship Couture + Koleksi Pendamping) */}
            <div id="koleksi-tema" className="space-y-10">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-[#FCE4D8] text-[#3D1A26] text-xs font-extrabold uppercase tracking-wider">
                    3 Tema Utama Baru · Signature Series
                  </span>
                  <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.035em]">
                    Tiga karakter desain berkelas butik, bebas tukar dalam satu klik.
                  </h2>
                </div>
                <Link
                  href="/builder/demo"
                  className="px-5 py-3 rounded-xl bg-[#142F32] text-[#F7D969] text-xs sm:text-sm font-extrabold hover:bg-[#1E4347] transition"
                >
                  Buka Semua di Studio →
                </Link>
              </div>

              {/* Row 1: 3 Flagship Themes (Moon Navy · Midnight Emerald · Seraphine) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {flagshipThemes.map((theme, idx) => {
                  const meta = THEME_CARD_META[theme.id] ?? THEME_CARD_META["moon-navy"]!;
                  const isLightToile = LIGHT_THEME_IDS.has(theme.id);
                  return (
                    <article
                      key={theme.id}
                      className="group rounded-[2.25rem] bg-white border border-[#E6DFD1] p-4 flex flex-col justify-between gap-5 shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-1.5"
                    >
                      <div className="space-y-4">
                        {/* Bespoke Couture Stage Preview */}
                        <div
                          className="relative h-[370px] rounded-[1.75rem] p-5 flex flex-col justify-between text-center overflow-hidden"
                          style={{
                            backgroundColor: theme.palettePreview.bg,
                            color: theme.palettePreview.ink,
                          }}
                        >
                          {meta.sceneBg && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={meta.sceneBg}
                              alt=""
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                              loading="lazy"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background: isLightToile
                                ? "radial-gradient(circle at 50% 45%, rgba(251,248,250,0.42) 0%, rgba(251,248,250,0.9) 85%)"
                                : `linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.18) 45%, ${theme.palettePreview.bg} 96%)`,
                            }}
                          />

                          <div className="relative z-10 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
                            <span
                              className="px-2.5 py-1 rounded-full backdrop-blur-sm"
                              style={{
                                backgroundColor: isLightToile
                                  ? "rgba(75,88,122,0.12)"
                                  : "rgba(255,255,255,0.14)",
                                color: theme.palettePreview.ink,
                              }}
                            >
                              0{idx + 1} · {meta.tagline}
                            </span>
                            <span
                              className="px-2.5 py-1 rounded-full"
                              style={{
                                backgroundColor: meta.pillBg,
                                color: meta.pillText,
                              }}
                            >
                              {theme.minTier}
                            </span>
                          </div>

                          {/* Signature Medallion / Capsule Portrait */}
                          <div className="relative z-10 my-auto space-y-2.5">
                            <div
                              className="font-script text-2xl leading-none"
                              style={{
                                color: isLightToile ? "#B69050" : "#F3DFB5",
                              }}
                            >
                              The Wedding of
                            </div>

                            <div
                              className={`w-34 h-44 mx-auto p-1.5 shadow-xl overflow-hidden ${
                                theme.id === "midnight-emerald"
                                  ? "rounded-t-[120px] rounded-b-2xl bg-[#063B37]/80"
                                  : "rounded-full bg-white/20"
                              }`}
                              style={{
                                border: meta.archBorder ?? "3px solid #D7BB83",
                              }}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={meta.photo}
                                alt={theme.name}
                                className={`w-full h-full object-cover ${
                                  theme.id === "midnight-emerald"
                                    ? "rounded-t-[114px] rounded-b-xl"
                                    : "rounded-full"
                                }`}
                                loading="lazy"
                              />
                            </div>

                            <div
                              className={`font-editorial text-3xl font-semibold leading-none pt-1 ${
                                isLightToile ? "font-small-caps tracking-[0.06em]" : ""
                              }`}
                            >
                              {coupleTitle}
                            </div>
                            <div className="text-[11px] font-semibold tracking-[0.16em] uppercase opacity-85">
                              {meta.dateLabel}
                            </div>
                          </div>

                          <div className="relative z-10">
                            <span
                              className="inline-block px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-md"
                              style={{
                                background: isLightToile
                                  ? "linear-gradient(135deg, #8094C9 0%, #E4B9C9 100%)"
                                  : "linear-gradient(90deg, #D7BB83 0%, #A38C5E 100%)",
                              }}
                            >
                              Buka Undangan
                            </span>
                          </div>
                        </div>

                        <div className="px-2 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xl font-extrabold text-[#142F32]">{theme.name}</h3>
                            <span className="text-[11px] font-bold text-[#4E6668]">
                              Auto-Scroll · EMV Gift
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#4E6668] leading-relaxed">
                            {theme.description}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 px-1 pb-1">
                        <Link
                          href={`/citra-dimas?theme=${encodeURIComponent(theme.id)}&to=Keluarga+Besar+Hendra`}
                          className="py-3 rounded-xl bg-[#F2ECE1] hover:bg-[#E7DEC9] text-center text-xs font-extrabold text-[#142F32] transition"
                        >
                          Lihat Demo Live ↗
                        </Link>
                        <Link
                          href={`/builder/demo?theme=${encodeURIComponent(theme.id)}`}
                          className="py-3 rounded-xl bg-[#142F32] hover:bg-[#1E4347] text-center text-xs font-extrabold text-[#F7D969] transition"
                        >
                          Pakai Tema Ini
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Row 2: Koleksi Tema Klasik & Editorial Lainnya */}
              <div className="pt-2 space-y-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#4E6668]">
                  Koleksi Editorial &amp; Watercolor Lainnya (Termasuk Paket Lite):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {companionThemes.map((theme) => {
                    const meta = THEME_CARD_META[theme.id] ?? THEME_CARD_META["jardin-ivoire"]!;
                    return (
                      <article
                        key={theme.id}
                        className="rounded-3xl bg-white border border-[#E8E1D3] p-4 flex flex-col justify-between gap-3.5 shadow-2xs hover:shadow-md transition"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-14 h-18 rounded-t-full rounded-b-xl p-1 shrink-0 overflow-hidden"
                            style={{ backgroundColor: meta.cardAccentBg }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={meta.photo}
                              alt={theme.name}
                              className="w-full h-full object-cover rounded-t-full rounded-b-lg"
                              loading="lazy"
                            />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <span
                              className="inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase"
                              style={{
                                backgroundColor: meta.pillBg,
                                color: meta.pillText,
                              }}
                            >
                              {theme.minTier}
                            </span>
                            <h3 className="text-sm font-extrabold text-[#142F32] truncate">
                              {theme.name}
                            </h3>
                            <p className="text-[11px] text-[#4E6668] line-clamp-2">
                              {theme.description}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            href={`/citra-dimas?theme=${encodeURIComponent(theme.id)}&to=Keluarga+Besar+Hendra`}
                            className="py-2 rounded-xl bg-[#F2ECE1] hover:bg-[#E7DEC9] text-center text-[11px] font-extrabold text-[#142F32] transition"
                          >
                            Lihat Live
                          </Link>
                          <Link
                            href={`/builder/demo?theme=${encodeURIComponent(theme.id)}`}
                            className="py-2 rounded-xl bg-[#142F32] hover:bg-[#1E4347] text-center text-[11px] font-extrabold text-[#FFFDF9] transition"
                          >
                            Pakai
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            WORLD 5: EUCALYPTUS MIST PRICING (#E6EFEA) — VALUE ANCHORED
           ================================================================ */}
        <section id="paket-harga" className="bg-[#E6EFEA] text-[#142F32] py-20 sm:py-28">
          <div className="max-w-5xl mx-auto px-5 space-y-10">
            <div className="flex flex-col items-center text-center space-y-4">
              <span className="px-4 py-1.5 rounded-full bg-[#142F32] text-[#F7D969] text-xs font-extrabold uppercase tracking-wider">
                Lebih Hemat dari Cetak 15 Lembar Undangan Kertas
              </span>
              <h2 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.035em] leading-[1.02] max-w-2xl">
                Sekali bayar untuk ratusan tamu, aktif penuh 365 hari.
              </h2>
              <p className="text-sm sm:text-base text-[#3D595B] font-medium max-w-lg">
                Susun drafnya gratis hari ini sampai benar-benar cocok di hati. Lunasi hanya saat
                undanganmu siap disebarkan.
              </p>

              <div className="inline-flex p-1.5 rounded-2xl bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setAudience("b2c")}
                  className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    audience === "b2c"
                      ? "bg-[#142F32] text-[#F7D969]"
                      : "text-[#142F32] hover:bg-[#F2ECE1]"
                  }`}
                >
                  Calon Pengantin
                </button>
                <button
                  type="button"
                  onClick={() => setAudience("wo")}
                  className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    audience === "wo"
                      ? "bg-[#142F32] text-[#F7D969]"
                      : "text-[#142F32] hover:bg-[#F2ECE1]"
                  }`}
                >
                  Wedding Organizer (White-Label)
                </button>
              </div>
            </div>

            {audience === "b2c" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                <div className="rounded-[2.25rem] bg-[#FFFDF9] p-8 flex flex-col justify-between gap-6 shadow-md border border-[#D5E3DC]">
                  <div className="space-y-4">
                    <div>
                      <span className="inline-block px-3 py-1 rounded-lg bg-[#E6EFEA] text-xs font-extrabold">
                        Paket Lite
                      </span>
                      <div className="text-5xl font-extrabold tracking-tight tabular-nums mt-3">
                        {formatRupiah(prices.LITE_IDR)}
                      </div>
                      <p className="text-xs sm:text-sm text-[#4E6668] mt-1">
                        Pilihan hemat &amp; rapi untuk sebar undangan ke seluruh kerabat.
                      </p>
                    </div>

                    <ul className="space-y-3 text-xs sm:text-sm font-medium pt-4 border-t border-[#E5ECE8]">
                      {[
                        "Masa tayang aktif penuh 365 hari",
                        "4 tema Lite elegan + penanda kecil Vowli",
                        "Maksimal 15 foto galeri WebP tajam",
                        "Musik latar bebas, cukup tempel link YouTube",
                        "Generator sebar WhatsApp & Buku Tamu RSVP",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#142F32] shrink-0 mt-0.5" strokeWidth={3} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/builder/demo"
                    className="w-full py-4 rounded-2xl bg-[#F2ECE1] hover:bg-[#E5DEC9] text-center text-sm font-extrabold text-[#142F32] transition"
                  >
                    Coba Draf Lite Gratis
                  </Link>
                </div>

                {/* Pro Highlight (#142F32 + #F7D969 + #FF8B6A) */}
                <div className="rounded-[2.25rem] bg-[#142F32] text-white p-8 flex flex-col justify-between gap-6 shadow-2xl">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3.5 py-1 rounded-lg bg-[#FF8B6A] text-[#142F32] text-xs font-extrabold">
                        Paket Pro · Pilihan 9 dari 10 Pasangan
                      </span>
                      <span className="text-xs font-bold text-[#F7D969]">Tanpa Watermark</span>
                    </div>

                    <div className="flex items-baseline gap-3 tabular-nums pt-1">
                      <span className="text-5xl font-extrabold tracking-tight text-[#F7D969]">
                        {formatRupiah(proTotalIdr)}
                      </span>
                      {promoDiscountIdr > 0 && !qrAddonActive && (
                        <span className="text-sm line-through text-white/50 font-bold">
                          {formatRupiah(prices.PRO_IDR)}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 pt-1">
                      {featuredPromo && (
                        <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/10 text-xs font-bold cursor-pointer">
                          <span>
                            Pakai kode {featuredPromo.code} (Hemat{" "}
                            {formatRupiah(featuredPromo.discountIdr)})
                          </span>
                          <input
                            type="checkbox"
                            checked={promoActive}
                            onChange={(e) => setPromoActive(e.target.checked)}
                            className="accent-[#F7D969] w-4 h-4 cursor-pointer"
                          />
                        </label>
                      )}
                      <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/10 text-xs font-bold cursor-pointer">
                        <span>
                          + Buku Tamu QR Check-in Meja Gedung (+
                          {formatRupiah(prices.ORDER_BUMP_QR_IDR)})
                        </span>
                        <input
                          type="checkbox"
                          checked={qrAddonActive}
                          onChange={(e) => setQrAddonActive(e.target.checked)}
                          className="accent-[#F7D969] w-4 h-4 cursor-pointer"
                        />
                      </label>
                    </div>

                    <ul className="space-y-3 text-xs sm:text-sm font-medium text-[#DFF0EE] pt-4 border-t border-white/15">
                      {[
                        "Bebas watermark + seluruh tema 3D Gate & Parallax",
                        "15 Foto WebP + Video YouTube (16:9 & Shorts 9:16)",
                        "Musik latar bebas dari link YouTube",
                        "Generator WA 4 gaya bahasa + Moderasi RSVP & Export CSV Pax",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#F7D969] shrink-0 mt-0.5" strokeWidth={3} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/builder/demo"
                    className="w-full py-4 rounded-2xl bg-[#FF8B6A] hover:bg-[#FF9D80] text-center text-sm font-extrabold text-[#142F32] transition shadow-lg"
                  >
                    Coba Susun Pro Gratis →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                <div className="rounded-[2.25rem] bg-[#FFFDF9] p-8 flex flex-col justify-between gap-6 shadow-md border border-[#D5E3DC]">
                  <div className="space-y-4">
                    <span className="inline-block px-3 py-1 rounded-lg bg-[#E6EFEA] text-xs font-extrabold">
                      Starter WO · 10 Kuota Klien
                    </span>
                    <div className="text-5xl font-extrabold tracking-tight tabular-nums">
                      {formatRupiah(prices.WO_QUOTA_10_IDR)}
                    </div>
                    <p className="text-sm text-[#4E6668]">
                      Modal hanya{" "}
                      <strong>
                        {formatRupiah(Math.round(prices.WO_QUOTA_10_IDR / 10))} per pasangan klien
                      </strong> dengan fasilitas
                      penuh setara Pro atas nama brand WO Anda sendiri.
                    </p>
                    <ul className="space-y-3 text-xs sm:text-sm font-medium pt-4 border-t border-[#E5ECE8]">
                      {[
                        "Footer White-Label: tampilkan nama, logo, & WhatsApp WO Anda",
                        "Aktivasi instan 1 klik potong kuota tanpa antre transfer per klien",
                        "Kelola seluruh jadwal klien dalam satu dasbor terpusat",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#142F32] shrink-0 mt-0.5" strokeWidth={3} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/reseller"
                    className="w-full py-4 rounded-2xl bg-[#142F32] text-[#FFFDF9] text-center text-sm font-extrabold hover:bg-[#1E4347] transition"
                  >
                    Buka Panel Partner WO
                  </Link>
                </div>

                <div className="rounded-[2.25rem] bg-[#3D1A26] text-white p-8 flex flex-col justify-between gap-6 shadow-2xl">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3.5 py-1 rounded-lg bg-[#FAD3C4] text-[#3D1A26] text-xs font-extrabold">
                        Agency Bundle · 25 Kuota
                      </span>
                      <span className="text-xs font-extrabold text-[#F7D969]">Margin Tertinggi</span>
                    </div>
                    <div className="text-5xl font-extrabold tracking-tight tabular-nums text-[#F7D969]">
                      {formatRupiah(prices.WO_QUOTA_25_IDR)}
                    </div>
                    <p className="text-sm text-white/85">
                      Modal hanya{" "}
                      <strong>{formatRupiah(Math.round(prices.WO_QUOTA_25_IDR / 25))} per klien</strong>. Bebas jual kembali atau
                      masukkan sebagai bonus bernilai tinggi pada paket WO Anda.
                    </p>
                    <ul className="space-y-3 text-xs sm:text-sm font-medium text-white/90 pt-4 border-t border-white/15">
                      {[
                        "25 kuota aktivasi undangan klien Pro White-Label",
                        "Riwayat pemotongan saldo kuota tercatat otomatis & transparan",
                        `Perpanjangan masa tayang tahunan mulai ${formatRupiah(prices.RENEW_LITE_IDR)}`,
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#F7D969] shrink-0 mt-0.5" strokeWidth={3} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/reseller"
                    className="w-full py-4 rounded-2xl bg-[#FF8B6A] text-[#142F32] text-center text-sm font-extrabold hover:bg-[#FF9D80] transition"
                  >
                    Ambil Paket 25 Kuota WO
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* ================================================================
          WORLD 6: MIDNIGHT AUBERGINE CLOSING STAGE (#1D1824) + PORCELAIN FOOTER
         ================================================================ */}
      <footer className="bg-[#1D1824] text-white pt-20 pb-14 px-5">
        <div className="max-w-6xl mx-auto space-y-14">
          <div className="text-center max-w-3xl mx-auto space-y-5">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.035em] leading-[1.02] text-[#F7D969]">
              Lihat dulu nama kalian di layar undangan hari ini — gratis tanpa syarat.
            </h2>
            <p className="text-sm sm:text-base text-white/80 max-w-xl mx-auto">
              Tidak perlu bayar di muka. Coba lengkapi draf pertamamu sekarang dan rasakan betapa
              mudahnya menyusun undangan pernikahan sendiri.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/builder/demo"
                className="px-8 py-4 rounded-2xl bg-[#FF8B6A] hover:bg-[#FF9D80] text-[#142F32] text-sm sm:text-base font-extrabold transition shadow-lg"
              >
                Mulai Buat Undangan Gratis →
              </Link>
              <Link
                href="/citra-dimas?to=Keluarga+Besar+Hendra"
                className="px-6 py-4 rounded-2xl border border-white/25 hover:bg-white/10 text-white text-sm sm:text-base font-bold transition"
              >
                Lihat Contoh Undangan Live
              </Link>
            </div>
          </div>

          <div className="rounded-[2.5rem] bg-[#FFFDF9] text-[#142F32] p-8 sm:p-12 shadow-2xl space-y-10">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
              <div className="space-y-3">
                <div className="font-extrabold text-base">Produk Vowli</div>
                <ul className="space-y-2 text-xs font-semibold text-[#4E6668]">
                  <li>
                    <Link href="/builder/demo" className="hover:text-[#142F32]">
                      Studio Builder 9-Tab
                    </Link>
                  </li>
                  <li>
                    <Link href="/citra-dimas" className="hover:text-[#142F32]">
                      Contoh Undangan Live
                    </Link>
                  </li>
                  <li>
                    <a href="#koleksi-tema" className="hover:text-[#142F32]">
                      Koleksi Tema 3D
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-extrabold text-base">Fitur Resepsi</div>
                <ul className="space-y-2 text-xs font-semibold text-[#4E6668]">
                  <li>Generator 200 Tamu WhatsApp</li>
                  <li>Amplop Digital 3D Tilt</li>
                  <li>Rekap Kehadiran &amp; Pax CSV</li>
                  <li>Scan QR Meja Penerima Tamu</li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-extrabold text-base">Wedding Organizer</div>
                <ul className="space-y-2 text-xs font-semibold text-[#4E6668]">
                  <li>
                    <Link href="/reseller" className="hover:text-[#142F32]">
                      Panel Partner White-Label
                    </Link>
                  </li>
                  <li>
                    <a href="#paket-harga" className="hover:text-[#142F32]">
                      Bundel 10 &amp; 25 Kuota
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-extrabold text-base">Akun</div>
                <ul className="space-y-2 text-xs font-semibold text-[#4E6668]">
                  <li>
                    <Link href="/dashboard" className="hover:text-[#142F32]">
                      Dashboard Saya
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="hover:text-[#142F32]">
                      Masuk Akun
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className="hover:text-[#142F32]">
                      Daftar Baru
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-[#E6E0D2] flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-3">
                <VowliBrandEmblem />
                <span className="text-xs font-semibold text-[#4E6668]">
                  © 2026 Vowli (`vowli.art`). Platform Undangan Pernikahan Digital 3D Self-Service.
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-xl bg-[#F2ECE1] text-xs font-extrabold text-[#142F32] hover:bg-[#E5DEC9] transition"
                >
                  Masuk
                </Link>
                <Link
                  href="/builder/demo"
                  className="px-5 py-2 rounded-xl bg-[#142F32] text-[#F7D969] text-xs font-extrabold hover:bg-[#1E4347] transition"
                >
                  Coba Gratis
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
