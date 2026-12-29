"use client";

import { FeatureCards, type FeatureIcon } from "@/components/landing/FeatureCards";
import { SocialProofToast } from "@/components/landing/SocialProofToast";
import { RegionSuggest } from "@/components/landing/RegionSuggest";
import { Check, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { normalizeVoucherCode, readStoredVoucher } from "@/lib/promo/storedVoucher";
import { EnvelopeShowcaseStage } from "@/components/landing/EnvelopeShowcaseStage";
import { VowliLogo, VowliMark } from "@/components/brand/VowliLogo";
import {
  DEFAULT_PRICE_TABLE,
  type FeaturedPromo,
  type PriceTable,
} from "@/lib/payments/priceTable";
import { formatRupiah, normalizeIndonesianPhone } from "@/lib/format";
import { sanitizeSlug } from "@/lib/validators";
import { THEME_LIST } from "@/themes/registry";
import { TIER_LABEL } from "@/lib/tiers";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { trackPixel } from "@/lib/analytics/metaPixel";


/** Tema berlatar terang: teks gelap di atas ilustrasi. */
/** Jumlah tema adat paket Gold (dihitung dari registry). */
const GOLD_THEME_COUNT = THEME_LIST.filter((t) => t.minTier === "gold").length;

/** Tiga tema andalan yang tampil besar di katalog landing. Ubah urutan/isi di sini. */
// 2 tema pilihan dari tiap kategori: Lite, Pro, Gold, Minimalist.
const FEATURED_THEME_IDS: ReadonlyArray<string> = [
  "jardin-ivoire",
  "lumiere-royale",
  "amethyst-dusk",
  "borealis-vow",
  "keraton-kencana",
  "bundo-suntiang",
  "noir-and-petal",
  "sable-and-sand",
];

export const LIGHT_THEME_IDS: ReadonlySet<string> = new Set(["seraphine", "jardin-ivoire", "serenade-lotus", "sylvan-mist", "lumiere-royale", "celestia-frost", "amethyst-dusk", "terra-relief", "autumn-mist", "zen-harmony", "keraton-kencana", "gigi-balang", "bundo-suntiang", "ulos-toba", "puri-kamboja", "siger-parahyangan", "songket-sriwijaya", "balla-kencana", "pinto-aceh", "siger-tapis", "monochrome-atelier", "sable-and-sand", "sage-and-shadow", "slate-and-silver", "mauve-noir"]);

export const THEME_CARD_META: Readonly<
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
  "keraton-kencana": {
    pillBg: "#422B1F",
    pillText: "#F7F1E5",
    cardAccentBg: "#EFE5D2",
    sceneBg: "/themes/keraton-kencana/scene.webp",
    archBorder: "4px double #C99D4A",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "6 Mei 2028",
    venue: "Pendopo Agung · Yogyakarta",
    tagline: "Gapura Jati & Untaian Melati",
  },
  "gigi-balang": {
    pillBg: "#1D5E46",
    pillText: "#FAF6EC",
    cardAccentBg: "#F1EBD9",
    sceneBg: "/themes/gigi-balang/scene.webp",
    archBorder: "4px double #D9A63A",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "13 Mei 2028",
    venue: "Rumah Betawi · Setu Babakan",
    tagline: "Rumah Panggung & Mawar Merah",
  },
  "bundo-suntiang": {
    pillBg: "#7E1922",
    pillText: "#FAF3E8",
    cardAccentBg: "#F2E8D8",
    sceneBg: "/themes/bundo-suntiang/scene.webp",
    archBorder: "4px double #D9A744",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "17 Juni 2028",
    venue: "Balairung Sari · Padang",
    tagline: "Rumah Gadang & Mawar Marun",
  },
  "ulos-toba": {
    pillBg: "#8B2323",
    pillText: "#F8F4EC",
    cardAccentBg: "#F0E9DA",
    sceneBg: "/themes/ulos-toba/scene.webp",
    archBorder: "4px double #C99D4A",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "24 Juni 2028",
    venue: "Gedung Serbaguna · Parapat",
    tagline: "Gorga Toba & Mawar Marun",
  },
  "puri-kamboja": {
    pillBg: "#8E3426",
    pillText: "#FAF4EA",
    cardAccentBg: "#F2E8D6",
    sceneBg: "/themes/puri-kamboja/scene.webp",
    archBorder: "4px double #D4A446",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "12 Juli 2028",
    venue: "Wantilan Puri · Ubud",
    tagline: "Gapura Puri & Bunga Kamboja",
  },
  "siger-parahyangan": {
    pillBg: "#4F6B60",
    pillText: "#F8F7F4",
    cardAccentBg: "#EEF1ED",
    sceneBg: "/themes/siger-parahyangan/scene.webp",
    archBorder: "4px double #C9B27C",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "9 September 2028",
    venue: "Saung Sunda · Lembang",
    tagline: "Siger Sunda & Melati Putih",
  },
  "songket-sriwijaya": {
    pillBg: "#8C1D3A",
    pillText: "#FBF5EC",
    cardAccentBg: "#F4EADB",
    sceneBg: "/themes/songket-sriwijaya/scene.webp",
    archBorder: "4px double #E0AE3E",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "21 Oktober 2028",
    venue: "Rumah Limas · Palembang",
    tagline: "Songket Emas & Teratai Musi",
  },
  "balla-kencana": {
    pillBg: "#165A68",
    pillText: "#FAF6EE",
    cardAccentBg: "#F1EBDD",
    sceneBg: "/themes/balla-kencana/scene.webp",
    archBorder: "4px double #DFA93B",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "18 November 2028",
    venue: "Balla Lompoa · Gowa",
    tagline: "Pinisi Senja & Anggrek Ungu",
  },
  "pinto-aceh": {
    pillBg: "#1B5E4B",
    pillText: "#FAF6EE",
    cardAccentBg: "#F1EBDD",
    sceneBg: "/themes/pinto-aceh/scene.webp",
    archBorder: "4px double #D9A73B",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "2 Desember 2028",
    venue: "Meuligoe · Banda Aceh",
    tagline: "Pintu Aceh & Melati Putih",
  },
  "siger-tapis": {
    pillBg: "#8E3E24",
    pillText: "#FAF4E8",
    cardAccentBg: "#F2E8D6",
    sceneBg: "/themes/siger-tapis/scene.webp",
    archBorder: "4px double #E0AC3A",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "16 Desember 2028",
    venue: "Sesat Agung · Bandar Lampung",
    tagline: "Siger Emas & Kain Tapis",
  },  "monochrome-atelier": {
    pillBg: "#262422",
    pillText: "#F4F2EF",
    cardAccentBg: "#EAE7E2",
    sceneBg: "/themes/monochrome-atelier/scene.webp",
    archBorder: "4px double #8C857B",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "12 Juni 2027",
    venue: "Galeri Nasional · Jakarta",
    tagline: "Monochrome & Olive Shadow",
  },
  "sable-and-sand": {
    pillBg: "#4A423A",
    pillText: "#F2EAE0",
    cardAccentBg: "#E8DDCE",
    sceneBg: "/themes/sable-and-sand/scene.webp",
    archBorder: "4px double #9A8D7F",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "4 Agustus 2027",
    venue: "Villa Pasir Putih · Ubud",
    tagline: "Sable & Olive Shadow",
  },
  "sage-and-shadow": {
    pillBg: "#4F5D4E",
    pillText: "#F6F7F4",
    cardAccentBg: "#E9EEE6",
    sceneBg: "/themes/sage-and-shadow/scene.webp",
    archBorder: "4px double #6B7A6A",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "26 September 2027",
    venue: "Taman Botani · Bogor",
    tagline: "Sage Leaf & Quiet Arch",
  },
  "slate-and-silver": {
    pillBg: "#343638",
    pillText: "#F2F2F2",
    cardAccentBg: "#E6E7E8",
    sceneBg: "/themes/slate-and-silver/scene.webp",
    archBorder: "4px double #7A7F85",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "18 Oktober 2027",
    venue: "Ruang Seni Kota · Surabaya",
    tagline: "Slate Palm & Silver Arch",
  },
  "mauve-noir": {
    pillBg: "#A47775",
    pillText: "#F5ECEB",
    cardAccentBg: "#EADCDA",
    sceneBg: "/themes/mauve-noir/scene.webp",
    archBorder: "4px double #C49A96",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "14 November 2027",
    venue: "Rumah Kaca · Bandung",
    tagline: "Dusty Rose & Charcoal",
  },
  "noir-and-petal": {
    pillBg: "#E8CFC2",
    pillText: "#1E1E1E",
    cardAccentBg: "#2A2A2A",
    sceneBg: "/themes/noir-and-petal/scene.webp",
    archBorder: "4px double #E8CFC2",
    photo: "/images/demo/hero-couple.webp",
    dateLabel: "31 Desember 2027",
    venue: "The Ritz-Carlton · Jakarta",
    tagline: "Noir Frame & Peach Rose",
  },
};

/* ==========================================================================
   Redesign Fase 1 (Design System v1.0): Warm Ivory editorial + Charcoal CTA.
   Semua tautan & handler tetap memakai rute yang sudah ada.
   ========================================================================== */

const NAV_LINKS: ReadonlyArray<{ href: string; label: string; wo?: boolean }> = [
  { href: "#tema", label: "Tema" },
  { href: "#fitur", label: "Fitur" },
  { href: "#harga", label: "Harga" },
  { href: "#harga", label: "Untuk WO", wo: true },
];

const STEPS: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: "Pilih tema, isi data dari HP",
    body: "Daftar sekali dengan email, lalu isi nama mempelai, tanggal, lokasi, dan foto langsung dari HP.",
  },
  {
    title: "Cek pratinjau gratis",
    body: "Setiap ketikan langsung terlihat di layar HP. Kirim tautan pratinjau ke keluarga sebelum memutuskan.",
  },
  {
    title: "Bayar QRIS, sebar lewat WhatsApp",
    body: "Setelah aktif, pesan undangan untuk tiap tamu sudah tersusun rapi dan tinggal dikirim.",
  },
];

const FEATURES: ReadonlyArray<{ title: string; body: string; icon: FeatureIcon }> = [
  {
    title: "Gerbang sampul 3D",
    body: "Tamu membuka undangan seperti membuka amplop. Halus di WhatsApp Android, tanpa tersendat.",
    icon: "envelope" as const,
  },
  {
    title: "Pesan WhatsApp untuk 200 tamu",
    body: "Tempel daftar nama, pilih gaya bahasa, dan tiap tamu mendapat tautan dengan namanya sendiri.",
    icon: "chat" as const,
  },
  {
    title: "Buku tamu dan RSVP",
    body: "Ucapan dan jumlah hadir terkumpul di satu tempat, bisa dimoderasi dan diunduh sebagai CSV. Tersedia di paket Pro, Gold, dan tema Minimalist.",
    icon: "book" as const,
  },
  {
    title: "Amplop digital",
    body: "Nomor rekening, QRIS pribadi, dan alamat kado fisik, dengan tombol salin sekali sentuh.",
    icon: "gift" as const,
  },
  {
    title: "Musik dari YouTube",
    body: "Tempel tautan lagu pilihan kalian. Tanpa unggah file, tanpa urusan lisensi.",
    icon: "music" as const,
  },
  {
    title: "Bebas revisi",
    body: "Salah tulis nama atau ganti jam acara? Ubah kapan saja, tamu langsung melihat versi terbaru.",
    icon: "refresh" as const,
  },
];

const FAQS: ReadonlyArray<{ q: string; a: (p: PriceTable) => string }> = [
  {
    q: "Apakah benar-benar gratis untuk mencoba?",
    a: () =>
      "Ya. Menyusun undangan dan melihat pratinjaunya tidak dikenai biaya. Anda baru membayar saat ingin mengaktifkan undangan untuk disebar.",
  },
  {
    q: "Berapa lama undangan aktif?",
    a: (p) =>
      `Aktif 365 hari sejak pembayaran. Setelah itu bisa diperpanjang mulai ${formatRupiah(p.RENEW_LITE_IDR)} untuk satu tahun lagi.`,
  },
  {
    q: "Bagaimana cara membayar?",
    a: () =>
      "Lewat QRIS dari aplikasi bank atau dompet digital apa pun. Undangan aktif setelah pembayaran terkonfirmasi.",
  },
  {
    q: "Apa bedanya paket Lite, Pro, dan Gold?",
    a: () =>
      "Lite memakai tema Lite dan menampilkan penanda kecil Vowli. Pro membuka tema Lite dan Pro, tanpa penanda Vowli, dan menambah video YouTube serta unggah musik MP3. Gold berisi semua fitur Pro ditambah koleksi tema adat Nusantara.",
  },
  {
    q: "Bisa ganti tema setelah mengisi data?",
    a: () =>
      "Bisa. Isi data tetap tersimpan saat Anda berganti tema, selama temanya termasuk dalam paket Anda.",
  },
  {
    q: "Saya Wedding Organizer. Apakah ada paket khusus?",
    a: (p) =>
      `Ada. Beli kuota ${formatRupiah(p.WO_QUOTA_10_IDR)} untuk 10 klien atau ${formatRupiah(p.WO_QUOTA_25_IDR)} untuk 25 klien, lalu tampilkan nama, logo, dan WhatsApp brand Anda di setiap undangan.`,
  },
];

type ThemeFilter = "semua" | "lite" | "pro" | "gold" | "minimalis";

const FILTERS: ReadonlyArray<{ id: ThemeFilter; label: string }> = [
  { id: "semua", label: "Semua" },
  { id: "lite", label: "Lite" },
  { id: "pro", label: "Pro" },
  { id: "gold", label: "Gold" },
  { id: "minimalis", label: "Minimalist" },
];

const BTN_PRIMARY =
  "inline-flex items-center justify-center h-11 px-6 rounded-pill bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors duration-150";
const BTN_SECONDARY =
  "inline-flex items-center justify-center h-11 px-6 rounded-pill border border-vowli-border bg-white text-vowli-ink text-sm font-semibold hover:border-vowli-ink transition-colors duration-150";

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
  const [brideName, setBrideName] = useState("Citra");
  const [groomName, setGroomName] = useState("Dimas");
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>("semua");
  const [showAllThemes, setShowAllThemes] = useState(false);
  const [audience, setAudience] = useState<"b2c" | "wo">("b2c");
  const [promoActive, setPromoActive] = useState(true);
  const [qrAddonActive, setQrAddonActive] = useState(false);

  const [adVoucher, setAdVoucher] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    // Hanya kode di tautan yang sedang dibuka. Kode lama di browser tidak ikut dibawa,
    // supaya promo pilihan owner di admin yang dipakai.
    setAdVoucher(normalizeVoucherCode(p.get("voucher") ?? p.get("promo")));
  }, []);
  // Satu pintu masuk: daftar (bila perlu) lalu langsung ke editor undangan sendiri.
  const startHref = (themeId?: string) => {
    const qs = new URLSearchParams();
    if (themeId) qs.set("theme", themeId);
    // Nama yang sudah diketik di kartu amplop ikut ke draf (tidak perlu mengetik ulang).
    const typedBride = brideName.trim();
    const typedGroom = groomName.trim();
    if (typedBride && typedGroom && (typedBride !== "Citra" || typedGroom !== "Dimas")) {
      qs.set("w", typedBride.slice(0, 30));
      qs.set("p", typedGroom.slice(0, 30));
    }
    const code = adVoucher ?? (featuredPromo && promoActive ? featuredPromo.code : null);
    if (code) qs.set("voucher", code);
    return `/mulai${qs.size ? `?${qs.toString()}` : ""}`;
  };

  const cleanBride = brideName.trim() || "Citra";
  const cleanGroom = groomName.trim() || "Dimas";
  const coupleTitle = `${cleanBride} & ${cleanGroom}`;
  const liveSlug = useMemo(
    () => sanitizeSlug(`${cleanBride}-${cleanGroom}`) || "citra-dimas",
    [cleanBride, cleanGroom],
  );

  const visibleThemes = useMemo(
    () =>
      THEME_LIST.filter((t) => {
        if (themeFilter === "semua") return true;
        if (themeFilter === "minimalis") return t.category === "minimalis";
        if (themeFilter === "pro") return t.minTier === "pro" && t.category !== "minimalis";
        return t.minTier === themeFilter;
      }),
    [themeFilter],
  );
  const featuredThemes = useMemo(
    () =>
      FEATURED_THEME_IDS.map((id) => visibleThemes.find((t) => t.id === id)).filter(
        (t): t is (typeof visibleThemes)[number] => Boolean(t),
      ),
    [visibleThemes],
  );
  const featuredRef = useRef<HTMLDivElement | null>(null);
  const featuredPaused = useRef(false);
  const featuredCount = featuredThemes.length;
  // Carousel tema andalan bergeser otomatis; berhenti saat disentuh/di-hover atau reduced-motion.
  useEffect(() => {
    const el = featuredRef.current;
    if (!el || featuredCount < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (featuredPaused.current || document.hidden) return;
      const cards = Array.from(el.children) as HTMLElement[];
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      const next = cards.find((c) => c.offsetLeft - el.offsetLeft > el.scrollLeft + 8);
      if (next) el.scrollTo({ left: next.offsetLeft - el.offsetLeft, behavior: "smooth" });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [featuredCount]);
  const otherThemes = useMemo(
    () => visibleThemes.filter((t) => !FEATURED_THEME_IDS.includes(t.id)),
    [visibleThemes],
  );

  const promoDiscountIdr = featuredPromo && promoActive ? featuredPromo.discountIdr : 0;
  const proTotalIdr =
    prices.PRO_IDR - promoDiscountIdr + (qrAddonActive ? prices.ORDER_BUMP_QR_IDR : 0);

  return (
    <div className="vowli-ui min-h-screen flex flex-col bg-vowli-ivory text-vowli-ink selection:bg-vowli-gold/30">
      <SocialProofToast lang="id" />
      <RegionSuggest />
      {/* ===== Navbar: 1 baris, tenang ===== */}
      <header className="sticky top-0 z-50 bg-vowli-ivory/92 backdrop-blur border-b border-vowli-border">
        <div className="max-w-6xl mx-auto h-16 px-5 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Vowli, beranda" className="shrink-0">
            <VowliLogo markSize={38} />
          </Link>

          <nav aria-label="Menu utama" className="hidden md:flex items-center gap-1 text-sm font-medium text-vowli-muted">
            {NAV_LINKS.map((n) => (
              <a
                key={n.label}
                href={n.href}
                onClick={() => n.wo && setAudience("wo")}
                className="px-3.5 py-2 rounded-control hover:text-vowli-ink hover:bg-black/[0.04] transition-colors duration-150"
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center h-10 px-4 rounded-pill text-sm font-semibold text-vowli-ink hover:bg-black/[0.04] transition-colors duration-150"
            >
              Masuk
            </Link>
            <Link href={startHref()} className={`${BTN_PRIMARY} !h-10 !px-4 sm:!px-5`}>
              <span className="sm:hidden">Buat Gratis</span>
              <span className="hidden sm:inline">Buat Undangan Gratis</span>
            </Link>
            <button
              type="button"
              className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-control hover:bg-black/[0.05]"
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav aria-label="Menu seluler" className="md:hidden border-t border-vowli-border bg-vowli-ivory px-5 py-2">
            {[...NAV_LINKS, { href: "/login", label: "Masuk", wo: false }].map((n) => (
              <a
                key={n.label}
                href={n.href}
                onClick={() => {
                  if (n.wo) setAudience("wo");
                  setMenuOpen(false);
                }}
                className="flex items-center h-12 text-base font-medium border-b border-vowli-border last:border-b-0"
              >
                {n.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <section className="max-w-6xl mx-auto px-5 pt-12 pb-16 sm:pt-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-vowli-gold-deep">
              <VowliMark size={22} />
              Undangan Digital · Tanpa Antre Admin
            </p>
            <h1 className="font-editorial font-semibold text-[2.75rem] sm:text-6xl lg:text-[3.6rem] leading-[1.06] tracking-[-0.01em] mt-4 text-balance">
              Buat Undangan Pernikahan Sendiri, Siap Sebar dalam 5 Menit.
            </h1>
            <p className="text-base sm:text-lg text-vowli-muted leading-relaxed mt-5 max-w-lg">
              Susun dan lihat pratinjaunya gratis sampai cocok. Setelah siap, bayar lewat QRIS dan
              undangan aktif selama 1 tahun.
            </p>

            <div className="mt-8 max-w-lg rounded-card bg-white border border-vowli-line p-4 shadow-sm">
              <label className="block text-xs font-semibold text-vowli-muted mb-2" htmlFor="hero-bride">
                Ketik nama panggilan kalian, pratinjau amplop ikut berubah
              </label>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input
                  id="hero-bride"
                  type="text"
                  maxLength={14}
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  placeholder="Nama wanita"
                  aria-label="Nama panggilan wanita"
                  className="h-11 min-w-0 rounded-field border border-vowli-line bg-white px-3 text-sm font-semibold focus:border-vowli-royal focus:outline-none"
                />
                <span aria-hidden="true" className="font-editorial text-2xl text-vowli-gold">
                  &amp;
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  placeholder="Nama pria"
                  aria-label="Nama panggilan pria"
                  className="h-11 min-w-0 rounded-field border border-vowli-line bg-white px-3 text-sm font-semibold focus:border-vowli-royal focus:outline-none"
                />
              </div>
              <p className="vowli-num text-xs text-vowli-muted mt-2.5">
                Tautan Anda: <strong className="text-vowli-ink">vowli.art/{liveSlug}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-6">
              <Link href={startHref()} className={BTN_PRIMARY}>
                Buat Undangan Gratis
              </Link>
              <Link href="/citra-dimas?to=Keluarga+Besar+Hendra" className={BTN_SECONDARY}>
                Lihat Demo
              </Link>
            </div>
            <p className="text-xs text-vowli-muted mt-3">Tanpa kartu kredit. Langsung bisa dicek keluarga.</p>
          </div>

          <div className="lg:col-span-6">
            <EnvelopeShowcaseStage brideName={cleanBride} groomName={cleanGroom} slugPreview={liveSlug} />
          </div>
        </section>

        {/* ===== Cara kerja (urutan nyata, jadi bernomor) ===== */}
        <section id="cara-kerja" className="border-y border-vowli-border bg-white">
          <div className="max-w-6xl mx-auto px-5 py-16 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight max-w-xl">Tiga langkah dari kosong sampai tersebar</h2>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 mt-12">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span className="font-editorial text-5xl font-semibold text-vowli-gold vowli-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3 className="text-lg font-semibold mt-2">{s.title}</h3>
                  <p className="text-sm text-vowli-muted leading-relaxed mt-2">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ===== Katalog tema ===== */}
        <section id="tema" className="max-w-6xl mx-auto px-5 py-16 sm:py-24 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Pilih tema, tukar kapan saja</h2>
              <p className="text-vowli-muted mt-2 max-w-lg">
                Nama di kartu mengikuti yang Anda ketik di atas. Tekan Preview untuk membukanya seperti tamu.
              </p>
            </div>
            <div role="group" aria-label="Filter tema" className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={themeFilter === f.id}
                  onClick={() => setThemeFilter(f.id)}
                  className={`h-9 px-4 rounded-pill text-sm font-semibold border transition-colors duration-150 cursor-pointer ${
                    themeFilter === f.id
                      ? "bg-vowli-ink text-white border-vowli-ink"
                      : "bg-white text-vowli-muted border-vowli-border hover:border-vowli-ink hover:text-vowli-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {featuredThemes.length > 0 && (
            <>
              <h3 className="mt-10 text-sm font-semibold text-vowli-gold-deep">Tema andalan</h3>
              <div
                ref={featuredRef}
                onPointerEnter={() => (featuredPaused.current = true)}
                onPointerLeave={() => (featuredPaused.current = false)}
                onTouchStart={() => (featuredPaused.current = true)}
                onTouchEnd={() => window.setTimeout(() => (featuredPaused.current = false), 6000)}
                className="mt-3 -mx-5 px-5 sm:mx-0 sm:px-0 flex gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory scroll-px-5 sm:scroll-px-0 no-scrollbar pb-2"
              >
                {featuredThemes.map((theme) => {
                const meta = THEME_CARD_META[theme.id] ?? THEME_CARD_META["moon-navy"]!;
                const isLight = LIGHT_THEME_IDS.has(theme.id);
                return (
                  <article key={theme.id} className="group flex flex-col snap-start shrink-0 w-[74%] max-w-[320px] sm:max-w-none sm:w-[calc((100%-3rem)/3)]">
                    <div
                      className="relative aspect-[4/5] rounded-card overflow-hidden border border-vowli-border"
                      style={{ backgroundColor: theme.palettePreview.bg, color: theme.palettePreview.ink }}
                    >
                      {meta.sceneBg && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={meta.sceneBg}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-vowli group-hover:scale-[1.04]"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background: isLight
                            ? "radial-gradient(ellipse 72% 30% at 50% 64%, rgba(251,248,250,0.78) 0%, rgba(251,248,250,0.5) 55%, rgba(251,248,250,0) 100%)"
                            : `linear-gradient(180deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.15) 50%, ${theme.palettePreview.bg} 98%)`,
                        }}
                      />
                      <span
                        className="absolute top-3 left-3 z-10 h-6 px-2.5 inline-flex items-center rounded-pill text-xs font-semibold"
                        style={{ backgroundColor: meta.pillBg, color: meta.pillText }}
                      >
                        {TIER_LABEL[theme.minTier]}
                      </span>
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4 gap-3">
                        <div
                          className="w-24 h-32 sm:w-28 sm:h-36 p-1 overflow-hidden rounded-t-full rounded-b-xl bg-white/25"
                          style={{ border: meta.archBorder ?? "3px solid #D7BB83" }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={meta.photo}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            className="w-full h-full object-cover rounded-t-full rounded-b-lg"
                          />
                        </div>
                        <div className="font-editorial text-xl sm:text-2xl font-semibold leading-tight">{coupleTitle}</div>
                        <div className="text-xs font-medium opacity-85">{meta.dateLabel}</div>
                      </div>
                    </div>

                    <h3 className="text-base font-semibold mt-3">{theme.name}</h3>
                    <p className="text-[13px] sm:text-sm text-vowli-muted mt-1 line-clamp-2 min-h-[2.6em] leading-snug">{theme.description}</p>
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <Link
                        href={`/citra-dimas?theme=${encodeURIComponent(theme.id)}&to=Keluarga+Besar+Hendra`}
                        className="inline-flex items-center justify-center h-10 rounded-control border border-vowli-border bg-white text-sm font-semibold hover:border-vowli-ink transition-colors duration-150"
                      >
                        Preview
                      </Link>
                      <Link
                        href={startHref(theme.id)}
                        className="inline-flex items-center justify-center h-10 rounded-control bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors duration-150"
                      >
                        Pakai Tema
                      </Link>
                    </div>
                  </article>
                );
                })}
              </div>
            </>
          )}

          {otherThemes.length > 0 && (
            <>
              <div className="mt-10 flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-vowli-gold-deep">
                  {featuredThemes.length > 0 ? "Tema lainnya" : "Tema"}{" "}
                  <span className="vowli-num text-vowli-muted font-medium">({otherThemes.length})</span>
                </h3>
                <span className="text-xs text-vowli-muted hidden sm:inline">Ketuk tema untuk melihat preview</span>
              </div>
              <div className="mt-3 grid grid-cols-2 min-[460px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {otherThemes.map((theme, i) => {
                  const meta = THEME_CARD_META[theme.id] ?? THEME_CARD_META["moon-navy"]!;
                  const hiddenOnMobile = !showAllThemes && i >= 6;
                  return (
                    <article
                      key={theme.id}
                      className={`group flex flex-col min-w-0 ${hiddenOnMobile ? "hidden sm:flex" : ""}`}
                    >
                      <Link
                        href={`/citra-dimas?theme=${encodeURIComponent(theme.id)}&to=Keluarga+Besar+Hendra`}
                        aria-label={`Preview tema ${theme.name}`}
                        className="vowli-ui relative block aspect-[3/4] rounded-control overflow-hidden border border-vowli-border"
                        style={{ backgroundColor: theme.palettePreview.bg }}
                      >
                        {meta.sceneBg && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={meta.sceneBg}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-vowli group-hover:scale-[1.05]"
                          />
                        )}
                        <span
                          className="absolute top-1.5 left-1.5 h-5 px-2 inline-flex items-center rounded-pill text-[11px] font-semibold"
                          style={{ backgroundColor: meta.pillBg, color: meta.pillText }}
                        >
                          {TIER_LABEL[theme.minTier]}
                        </span>
                      </Link>
                      <div className="mt-2 flex items-start justify-between gap-1 min-w-0">
                        <h4 className="text-[13px] sm:text-sm font-semibold leading-tight line-clamp-2">{theme.name}</h4>
                      </div>
                      <Link
                        href={startHref(theme.id)}
                        className="mt-1 text-xs font-semibold text-vowli-gold-deep hover:text-vowli-ink underline-offset-2 hover:underline"
                      >
                        Pakai tema
                      </Link>
                    </article>
                  );
                })}
              </div>
              {!showAllThemes && otherThemes.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllThemes(true)}
                  className="sm:hidden mt-5 w-full h-11 rounded-control border border-vowli-border bg-white text-sm font-semibold text-vowli-ink"
                >
                  Lihat {otherThemes.length - 6} tema lainnya
                </button>
              )}
            </>
          )}
          {visibleThemes.length === 0 && (
            <p className="text-vowli-muted mt-10">Belum ada tema untuk filter ini. Pilih Semua untuk melihat seluruh tema.</p>
          )}
        </section>

        {/* ===== Fitur ===== */}
        <section id="fitur" className="bg-white border-y border-vowli-border scroll-mt-20">
          <div className="max-w-6xl mx-auto px-5 py-16 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight max-w-xl">Yang Anda dapat setelah undangan aktif</h2>
            <FeatureCards items={FEATURES} />
          </div>
        </section>

        {/* ===== Harga ===== */}
        <section id="harga" className="max-w-5xl mx-auto px-5 py-16 sm:py-24 scroll-mt-20">
          <div className="text-center">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Sekali bayar, aktif 365 hari</h2>
            <p className="text-vowli-muted mt-3 max-w-lg mx-auto">
              Susun draf gratis. Anda hanya membayar saat undangan siap disebar.
            </p>
            <div role="group" aria-label="Jenis pengguna" className="inline-flex p-1 rounded-pill bg-white border border-vowli-border mt-6">
              {(
                [
                  { id: "b2c", label: "Calon pengantin" },
                  { id: "wo", label: "Wedding Organizer" },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={audience === a.id}
                  onClick={() => setAudience(a.id)}
                  className={`h-10 px-5 rounded-pill text-sm font-semibold transition-colors duration-150 cursor-pointer ${
                    audience === a.id ? "bg-vowli-ink text-white" : "text-vowli-muted hover:text-vowli-ink"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          {audience === "b2c" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-10 items-stretch">
              <PriceCard
                name="Lite"
                price={formatRupiah(prices.LITE_IDR)}
                note="Hemat dan rapi untuk sebar ke seluruh kerabat."
                items={[
                  "Aktif 365 hari",
                  "4 tema Lite, dengan penanda kecil Vowli",
                  "Maksimal 15 foto galeri",
                  "Musik dari tautan YouTube",
                  "Generator pesan WhatsApp",
                ]}
                cta="Coba Draf Lite Gratis"
                href={startHref()}
              />
              <PriceCard
                featured
                name="Pro"
                price={formatRupiah(proTotalIdr)}
                strike={promoDiscountIdr > 0 && !qrAddonActive ? formatRupiah(prices.PRO_IDR) : undefined}
                note="Semua tema Lite dan Pro, tanpa penanda Vowli."
                items={[
                  "Semua tema Lite dan Pro, tanpa penanda Vowli",
                  "15 foto, video YouTube (16:9 dan Shorts 9:16)",
                  "Musik dari tautan YouTube pilihan Anda",
                  "Generator WhatsApp 4 gaya, moderasi RSVP, ekspor CSV",
                ]}
                cta="Coba Susun Pro Gratis"
                href={startHref()}
                extras={
                  <div className="space-y-2">
                    {featuredPromo && (
                      <label className="flex items-center justify-between gap-3 min-h-11 px-3 rounded-control bg-vowli-ivory border border-vowli-border text-sm cursor-pointer">
                        <span>
                          Pakai kode <strong>{featuredPromo.code}</strong>, hemat{" "}
                          <span className="vowli-num">{formatRupiah(featuredPromo.discountIdr)}</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={promoActive}
                          onChange={(e) => setPromoActive(e.target.checked)}
                          className="accent-[#111827] w-4 h-4 cursor-pointer"
                        />
                      </label>
                    )}
                    <label className="flex items-center justify-between gap-3 min-h-11 px-3 rounded-control bg-vowli-ivory border border-vowli-border text-sm cursor-pointer">
                      <span>
                        Tambah QR check-in meja tamu (+
                        <span className="vowli-num">{formatRupiah(prices.ORDER_BUMP_QR_IDR)}</span>)
                      </span>
                      <input
                        type="checkbox"
                        checked={qrAddonActive}
                        onChange={(e) => setQrAddonActive(e.target.checked)}
                        className="accent-[#111827] w-4 h-4 cursor-pointer"
                      />
                    </label>
                  </div>
                }
              />
              <PriceCard
                name="Gold"
                price={formatRupiah(prices.GOLD_IDR)}
                note={`Semua fitur Pro + ${GOLD_THEME_COUNT} tema adat Nusantara.`}
                items={[
                  "Semua fitur dan tema Pro",
                  `${GOLD_THEME_COUNT} tema adat: Jawa, Betawi, Minang, Batak, Bali, Sunda, dan lainnya`,
                  "Efek khas tiap tema, seperti kelopak melayang dan kilau emas",
                  "Tanpa penanda Vowli",
                ]}
                cta="Coba Tema Adat Gratis"
                href={startHref()}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-10 items-stretch">
              <PriceCard
                name="Starter WO"
                price={formatRupiah(prices.WO_QUOTA_10_IDR)}
                note={`10 kuota klien, ${formatRupiah(Math.round(prices.WO_QUOTA_10_IDR / 10))} per pasangan.`}
                items={[
                  "Footer white-label: nama, logo, dan WhatsApp WO Anda",
                  "Aktivasi 1 klik memotong kuota, tanpa antre transfer per klien",
                  "Semua jadwal klien dalam satu dasbor",
                ]}
                cta="Buka Panel Partner WO"
                href="/reseller"
              />
              <PriceCard
                featured
                badge="Margin terbaik"
                name="Agency Bundle"
                price={formatRupiah(prices.WO_QUOTA_25_IDR)}
                note={`25 kuota klien, ${formatRupiah(Math.round(prices.WO_QUOTA_25_IDR / 25))} per klien.`}
                items={[
                  "25 kuota aktivasi undangan white-label, termasuk tema adat Gold",
                  "Riwayat pemakaian kuota tercatat otomatis",
                  `Perpanjangan tahunan mulai ${formatRupiah(prices.RENEW_LITE_IDR)}`,
                ]}
                cta="Ambil Paket 25 Kuota"
                href="/reseller"
              />
            </div>
          )}
        </section>

        {/* ===== FAQ ===== */}
        <section id="faq" className="bg-white border-y border-vowli-border scroll-mt-20">
          <div className="max-w-3xl mx-auto px-5 py-16 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight">Pertanyaan yang sering muncul</h2>
            <div className="mt-8 border-b border-vowli-border">
              {FAQS.map((f) => (
                <details key={f.q} className="group border-t border-vowli-border">
                  <summary className="flex items-center justify-between gap-4 min-h-14 py-3 cursor-pointer list-none text-base font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-xl text-vowli-gold-deep transition-transform duration-200 ease-vowli group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="text-sm text-vowli-muted leading-relaxed pb-5 max-w-xl">{f.a(prices)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ===== Penutup ===== */}
        <section className="max-w-3xl mx-auto px-5 py-20 sm:py-28 text-center">
          <h2 className="font-editorial text-4xl sm:text-5xl font-semibold leading-[1.1] text-balance">
            Lihat nama kalian di layar undangan hari ini
          </h2>
          <p className="text-vowli-muted mt-4">Gratis, tanpa syarat. Bayar hanya kalau sudah cocok.</p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            <Link href={startHref()} className={BTN_PRIMARY}>
              Buat Undangan Gratis
            </Link>
            <Link href="/citra-dimas?to=Keluarga+Besar+Hendra" className={BTN_SECONDARY}>
              Lihat Demo
            </Link>
          </div>
        </section>
      </main>

      {/* ===== Footer minimalis ===== */}
      <footer className="bg-vowli-ink text-vowli-ivory">
        <div className="max-w-6xl mx-auto px-5 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div className="col-span-2 md:col-span-1">
            <VowliLogo tone="dark" markSize={38} />
            <p className="text-white/70 mt-3 max-w-[16rem]">Undangan pernikahan digital yang Anda susun sendiri.</p>
            <p className="mt-4 text-xs text-white/60">Language</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {[
                { href: "/sg", label: "English (Singapore)" },
                { href: "/my", label: "Bahasa Melayu" },
              ].map((l) => (
                <Link key={l.href} href={l.href} className="h-8 px-3 inline-flex items-center rounded-pill border border-white/25 text-xs font-semibold hover:bg-white/10">
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
          <FooterGroup
            title="Produk"
            links={[
              { href: "/builder/demo", label: "Studio Builder" },
              { href: "#tema", label: "Koleksi tema" },
              { href: "/citra-dimas", label: "Contoh undangan" },
              { href: "/blog", label: "Blog & tips" },
            ]}
          />
          <FooterGroup
            title="Wedding Organizer"
            links={[
              { href: "/reseller", label: "Panel partner" },
              { href: "#harga", label: "Paket kuota" },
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
        <div className="border-t border-white/10">
          <p className="max-w-6xl mx-auto px-5 py-5 text-xs text-white/60 flex flex-wrap gap-x-4 gap-y-1">
            <span>© 2026 Vowli · vowli.art</span>
            <Link href="/syarat-ketentuan" className="underline">Syarat &amp; Ketentuan</Link>
            <Link href="/kebijakan-privasi" className="underline">Kebijakan Privasi</Link>
            <Link href="/kebijakan-pengembalian" className="underline">Pengembalian Dana</Link>
          </p>
        </div>
      </footer>
      <AskWhatsappButton />
    </div>
  );
}

/**
 * Tombol mengambang "Tanya via WA". Pengunjung mengisi form singkat dulu (nama + nomor WA),
 * datanya tersimpan di mini CRM admin (tab Leads), lalu WhatsApp terbuka.
 */
function AskWhatsappButton() {
  const number = getAdminWhatsappNumber();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [interest, setInterest] = useState<"pengantin" | "wo" | "lainnya">("pengantin");
  const [weddingDate, setWeddingDate] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!number) return null;

  function readUtm() {
    const q = new URLSearchParams(window.location.search);
    const pick = (k: string) => q.get(k)?.slice(0, 80) || undefined;
    return {
      source: pick("utm_source"),
      medium: pick("utm_medium"),
      campaign: pick("utm_campaign"),
      content: pick("utm_content"),
      fbclid: q.has("fbclid") || undefined,
      voucher: readStoredVoucher() ?? undefined,
    };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Nama wajib diisi.");
      return;
    }
    if (!normalizeIndonesianPhone(phone)) {
      setError("Nomor WhatsApp belum benar, contoh: 081234567890.");
      return;
    }
    setBusy(true);
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 5000);
      try {
        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.trim(),
            interest,
            wedding_date: weddingDate.trim() || undefined,
            message: message.trim() || undefined,
            website,
            utm: readUtm(),
          }),
          signal: ctrl.signal,
        });
        if (res.status === 400) {
          const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
          setError(json.error?.message ?? "Periksa kembali data Anda.");
          return;
        }
      } catch {
        // Penyimpanan gagal/lambat: tetap lanjutkan ke WhatsApp agar calon pelanggan tidak hilang.
      } finally {
        window.clearTimeout(timer);
      }
      trackPixel("Lead", { content_name: "landing_whatsapp_form" });
      const lines = [
        `Halo Admin Vowli, saya ${name.trim()}.`,
        interest === "wo"
          ? "Saya Wedding Organizer dan tertarik dengan paket kuota."
          : "Saya tertarik membuat undangan pernikahan digital.",
        weddingDate.trim() ? `Rencana acara: ${weddingDate.trim()}.` : "",
        message.trim() ? `Pertanyaan: ${message.trim()}` : "Boleh tanya-tanya dulu?",
      ].filter(Boolean);
      window.location.assign(`https://wa.me/${number}?text=${encodeURIComponent(lines.join(" "))}`);
    } finally {
      setBusy(false);
    }
  }

  const field =
    "w-full min-h-11 rounded-xl border border-vowli-line bg-white px-3.5 text-sm focus:outline-none focus:border-vowli-ink";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          trackPixel("Contact", { content_name: "landing_whatsapp" });
        }}
        className="fixed right-4 bottom-5 z-40 inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:pl-3.5 sm:pr-4 rounded-full bg-[#25D366] text-white text-sm font-bold shadow-lg shadow-black/20 hover:brightness-95 cursor-pointer"
        aria-label="Tanya admin Vowli lewat WhatsApp"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5 fill-current">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm5.8 14.13c-.24.68-1.42 1.3-1.95 1.35-.5.05-.97.23-3.28-.68-2.78-1.1-4.55-3.95-4.69-4.13-.14-.18-1.12-1.49-1.12-2.85 0-1.35.71-2.02.96-2.29.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.48.24.56.8 1.94.87 2.08.07.14.12.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.12.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.34Z" />
        </svg>
        <span className="hidden sm:inline">Tanya via WA</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-wa-title"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        >
          <form
            onSubmit={submit}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-3.5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="ask-wa-title" className="text-lg font-bold text-vowli-ink">
                  Tanya admin Vowli
                </h2>
                <p className="text-xs text-vowli-muted leading-relaxed">
                  Isi singkat dulu supaya kami bisa membantu lebih cepat. Setelah itu WhatsApp langsung terbuka.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
                className="w-10 h-10 grid place-items-center rounded-full hover:bg-vowli-canvas cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block text-xs font-semibold text-vowli-ink">
              Nama
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Nama Anda" className={`${field} mt-1`} />
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              No. WhatsApp
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" className={`${field} mt-1`} />
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              Saya
              <select value={interest} onChange={(e) => setInterest(e.target.value as typeof interest)} className={`${field} mt-1`}>
                <option value="pengantin">Calon pengantin</option>
                <option value="wo">Wedding Organizer</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              Rencana tanggal acara <span className="font-normal text-vowli-muted">(opsional)</span>
              <input value={weddingDate} onChange={(e) => setWeddingDate(e.target.value)} placeholder="Contoh: Maret 2027" maxLength={40} className={`${field} mt-1`} />
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              Yang ingin ditanyakan <span className="font-normal text-vowli-muted">(opsional)</span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} maxLength={500} placeholder="Contoh: bisa dibuatkan? berapa lama jadinya?" className={`${field} mt-1 py-2.5`} />
            </label>
            {/* Jebakan bot: tersembunyi dari manusia. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="w-full min-h-12 rounded-xl bg-[#25D366] text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
              {busy ? "Membuka WhatsApp..." : "Lanjut ke WhatsApp"}
            </button>
            <p className="text-[11px] text-vowli-muted text-center">
              Nomor Anda hanya dipakai admin Vowli untuk membalas pertanyaan ini.
            </p>
          </form>
        </div>
      )}
    </>
  );
}

function FooterGroup({
  title,
  links,
}: {
  title: string;
  links: ReadonlyArray<{ href: string; label: string }>;
}) {
  return (
    <div>
      <div className="font-semibold text-white">{title}</div>
      <ul className="mt-3 space-y-2.5">
        {links.map((l) => (
          <li key={l.href + l.label}>
            {l.href.startsWith("#") ? (
              <a href={l.href} className="text-white/70 hover:text-white transition-colors duration-150">
                {l.label}
              </a>
            ) : (
              <Link href={l.href} className="text-white/70 hover:text-white transition-colors duration-150">
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PriceCard({
  name,
  price,
  strike,
  note,
  items,
  cta,
  href,
  featured = false,
  badge,
  extras,
}: {
  name: string;
  price: string;
  strike?: string;
  note: string;
  items: ReadonlyArray<string>;
  cta: string;
  href: string;
  featured?: boolean;
  badge?: string;
  extras?: React.ReactNode;
}) {
  return (
    <div
      className={`relative flex flex-col rounded-card bg-white p-7 sm:p-8 ${
        featured ? "border-2 border-vowli-gold shadow-md" : "border border-vowli-line shadow-sm"
      }`}
    >
      {featured && (
        <span className="absolute -top-3 left-7 h-6 px-3 inline-flex items-center rounded-pill bg-vowli-gold text-white text-xs font-bold">
          {badge ?? "Paling Laris"}
        </span>
      )}
      <h3 className="text-base font-semibold">{name}</h3>
      <div className="vowli-num flex items-baseline gap-3 mt-2">
        <span className="text-4xl font-extrabold tracking-tight">{price}</span>
        {strike && <span className="text-sm line-through text-vowli-muted">{strike}</span>}
      </div>
      <p className="text-sm text-vowli-muted mt-1.5">{note}</p>
      {extras && <div className="mt-5">{extras}</div>}
      <ul className="space-y-3 text-sm mt-6 pt-6 border-t border-vowli-line grow">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-2.5">
            <Check className="w-4 h-4 mt-0.5 shrink-0 text-vowli-ok" strokeWidth={3} />
            <span>{it}</span>
          </li>
        ))}
      </ul>
      <Link href={href} className={`${featured ? BTN_PRIMARY : BTN_SECONDARY} w-full mt-7`}>
        {cta}
      </Link>
    </div>
  );
}
