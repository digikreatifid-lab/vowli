"use client";

import { FeatureCards, type FeatureIcon } from "@/components/landing/FeatureCards";
import { SocialProofToast } from "@/components/landing/SocialProofToast";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { VowliLogo, VowliMark } from "@/components/brand/VowliLogo";
import { EnvelopeShowcaseStage } from "@/components/landing/EnvelopeShowcaseStage";
import { LIGHT_THEME_IDS, THEME_CARD_META } from "@/components/landing/InteractiveLandingClient";
import { TIER_LABEL } from "@/lib/tiers";
import { THEME_LIST } from "@/themes/registry";
import type { GuestLang } from "@/lib/i18n/guest";

/**
 * Halaman depan khusus pasar luar negeri (/en, /my, /ae): tampilan mengikuti landing utama,
 * hanya tema Lite, Pro, dan Minimalis (tanpa tema adat). Pesanan masuk lewat WhatsApp lalu admin
 * membuatkan undangan lewat "Pesanan Cepat". Harga belum ditampilkan sampai pemilik menetapkannya.
 */
export type Market = "en" | "my" | "ae" | "us" | "sg";

interface Copy {
  lang: GuestLang;
  htmlLang: string;
  dir?: "rtl";
  tag: string;
  h1: string;
  sub: string;
  ctaWa: string;
  ctaPreview: string;
  stepsTitle: string;
  steps: ReadonlyArray<{ t: string; d: string }>;
  themesTitle: string;
  themesSub: string;
  preview: string;
  featuresTitle: string;
  features: ReadonlyArray<string>;
  pricingTitle: string;
  pricingBody: string;
  faqTitle: string;
  faq: ReadonlyArray<{ q: string; a: string }>;
  waMessage: string;
  footer: string;
  name: string;
  partner: string;
  navTheme: string;
  navHow: string;
  navFeatures: string;
  navFaq: string;
  nameLabel: string;
  bridePh: string;
  groomPh: string;
  demo: string;
  noCard: string;
  filters: { all: string; lite: string; pro: string; minimal: string };
  featured: string;
  others: string;
  useTheme: string;
  tapHint: string;
  closeTitle: string;
  closeSub: string;
  stepsHeading: string;
  locale: string;
  plans: {
    once: string;
    popular: string;
    addons: string;
    lite: { price: string; note: string; items: ReadonlyArray<string> };
    pro: { price: string; note: string; items: ReadonlyArray<string> };
  };
}

const COPY_BASE: Readonly<Record<"en" | "my" | "ae", Copy>> = {
  en: {
      lang: "en",
      htmlLang: "en-GB",
      tag: "Digital wedding invitations",
      h1: "A beautiful wedding invitation, ready to share in a day",
      sub: "Elegant themes with RSVP, guestbook, countdown, music and a digital gift envelope. Everything in English, built for you by our team.",
      ctaWa: "Order on WhatsApp",
      ctaPreview: "See a live invitation",
      stepsTitle: "How it works",
      steps: [
        { t: "Choose a theme", d: "Open any theme below and see it exactly as your guests will." },
        { t: "Send us your details", d: "Names, date, venue and photos on WhatsApp. We guide you through the rest." },
        { t: "Approve and share", d: "We build it, you check it, then send one personal link to each guest." },
      ],
      themesTitle: "Pick a theme you love",
      themesSub: "Every theme opens in English, with names and details you can change.",
      preview: "Preview",
      featuresTitle: "Everything your guests need",
      features: [
        "Personal link for every guest, with their name on the cover",
        "RSVP and guestbook with wishes (Pro and Minimalist themes)",
        "Countdown, map directions and add-to-calendar",
        "Background music from a YouTube link",
        "Digital gift envelope with bank details and QR",
        "Valid for 365 days after activation",
      ],
      pricingTitle: "Pricing",
      pricingBody: "Simple one-time prices in pounds. Minimalist themes are included in the Pro package.",
      faqTitle: "Questions",
      faq: [
        { q: "Can my guests read it in English?", a: "Yes. The labels, buttons, RSVP form and dates are in British English. Text you write yourself stays as you wrote it." },
        { q: "How do I pay?", a: "We confirm the payment method with you on WhatsApp before we start." },
        { q: "How long does it take?", a: "Usually within one working day after we receive your details and photos." },
      ],
      waMessage: "Hello Vowli, I would like to order a wedding invitation in English.",
      footer: "Vowli · digital wedding invitations",
      name: "Emma", partner: "James",
      navTheme: "Themes", navHow: "How it works", navFeatures: "Features", navFaq: "FAQ",
      nameLabel: "Type your first names and the envelope preview changes with you",
      bridePh: "Bride", groomPh: "Groom",
      demo: "See demo", noCard: "No payment now. Preview first, decide later.",
      filters: { all: "All", lite: "Lite", pro: "Pro", minimal: "Minimalist" },
      featured: "Featured themes", others: "More themes", useTheme: "Choose theme", tapHint: "Tap a theme to preview",
      closeTitle: "See your names on the invitation today", closeSub: "Preview is free. Pay only when you love it.",
      stepsHeading: "Three steps from blank to shared",
      locale: "en-GB",
      plans: {
        once: "one-time · valid 365 days",
        popular: "Most popular",
        addons: "Optional extras: QR check-in tickets, 24-hour rush delivery, extra revisions. Ask us on WhatsApp.",
        lite: { price: "£25", note: "Simple and tidy for sharing with family and friends.", items: ["Valid for 365 days", "4 Lite themes, with a small Vowli mark", "Up to 15 gallery photos", "Background music from a YouTube link", "WhatsApp message generator with a personal link per guest"] },
        pro: { price: "£45", note: "Every Lite, Pro and Minimalist theme, with guestbook and RSVP.", items: ["All Lite, Pro and Minimalist themes, no Vowli mark", "Guestbook and RSVP with moderation and CSV export", "15 photos and YouTube video", "Background music from a YouTube link", "WhatsApp message generator with a personal link per guest"] },
      },
  },
  my: {
      lang: "ms",
      htmlLang: "ms-MY",
      tag: "Jemputan kahwin digital",
      h1: "Jemputan kahwin yang cantik, siap dikongsi dalam sehari",
      sub: "Tema elegan lengkap dengan RSVP, buku tetamu, kiraan detik, muzik dan sampul hadiah digital. Semuanya dalam Bahasa Melayu, disiapkan oleh pasukan kami.",
      ctaWa: "Tempah melalui WhatsApp",
      ctaPreview: "Lihat jemputan sebenar",
      stepsTitle: "Cara ia berfungsi",
      steps: [
        { t: "Pilih tema", d: "Buka mana-mana tema di bawah dan lihat seperti yang tetamu anda lihat." },
        { t: "Hantar maklumat anda", d: "Nama, tarikh, lokasi dan gambar melalui WhatsApp. Kami bantu selebihnya." },
        { t: "Semak dan kongsi", d: "Kami siapkan, anda semak, kemudian hantar satu pautan peribadi kepada setiap tetamu." },
      ],
      themesTitle: "Pilih tema yang anda suka",
      themesSub: "Setiap tema dipaparkan dalam Bahasa Melayu, dengan nama dan butiran yang boleh diubah.",
      preview: "Pratonton",
      featuresTitle: "Semua yang tetamu perlukan",
      features: [
        "Pautan peribadi untuk setiap tetamu, lengkap dengan nama pada kulit depan",
        "RSVP dan buku tetamu dengan ucapan (pakej Pro dan tema Minimalis)",
        "Kiraan detik, arah peta dan simpan ke kalendar",
        "Muzik latar daripada pautan YouTube",
        "Sampul hadiah digital dengan butiran bank dan kod QR",
        "Sah selama 365 hari selepas pengaktifan",
      ],
      pricingTitle: "Harga",
      pricingBody: "Harga sekali bayar dalam Ringgit. Tema Minimalis termasuk dalam pakej Pro.",
      faqTitle: "Soalan lazim",
      faq: [
        { q: "Adakah tetamu boleh membacanya dalam Bahasa Melayu?", a: "Ya. Label, butang, borang RSVP dan tarikh dalam Bahasa Melayu. Teks yang anda taip sendiri kekal seperti yang ditulis." },
        { q: "Bagaimana cara pembayaran?", a: "Kami sahkan kaedah pembayaran bersama anda melalui WhatsApp sebelum bermula." },
        { q: "Berapa lama tempohnya?", a: "Biasanya dalam satu hari bekerja selepas kami terima maklumat dan gambar anda." },
      ],
      waMessage: "Hai Vowli, saya ingin menempah jemputan kahwin dalam Bahasa Melayu.",
      footer: "Vowli · jemputan kahwin digital",
      name: "Aisyah", partner: "Danial",
      navTheme: "Tema", navHow: "Cara ia berfungsi", navFeatures: "Ciri-ciri", navFaq: "Soalan lazim",
      nameLabel: "Taip nama panggilan anda, pratonton sampul turut berubah",
      bridePh: "Pengantin perempuan", groomPh: "Pengantin lelaki",
      demo: "Lihat demo", noCard: "Tiada bayaran sekarang. Pratonton dahulu, putuskan kemudian.",
      filters: { all: "Semua", lite: "Lite", pro: "Pro", minimal: "Minimalis" },
      featured: "Tema pilihan", others: "Tema lain", useTheme: "Pilih tema", tapHint: "Ketik tema untuk pratonton",
      closeTitle: "Lihat nama anda pada jemputan hari ini", closeSub: "Pratonton percuma. Bayar hanya jika anda berpuas hati.",
      stepsHeading: "Tiga langkah dari kosong hingga dikongsi",
      locale: "ms-MY",
      plans: {
        once: "sekali bayar · sah 365 hari",
        popular: "Paling popular",
        addons: "Tambahan pilihan: tiket daftar masuk QR, siap dalam 24 jam, semakan tambahan. Tanya kami di WhatsApp.",
        lite: { price: "RM 49", note: "Ringkas dan kemas untuk dikongsi kepada keluarga dan rakan.", items: ["Sah selama 365 hari", "4 tema Lite, dengan tanda kecil Vowli", "Sehingga 15 gambar galeri", "Muzik latar daripada pautan YouTube", "Penjana mesej WhatsApp dengan pautan peribadi setiap tetamu"] },
        pro: { price: "RM 89", note: "Semua tema Lite, Pro dan Minimalis, lengkap dengan buku tetamu dan RSVP.", items: ["Semua tema Lite, Pro dan Minimalis, tanpa tanda Vowli", "Buku tetamu dan RSVP dengan moderasi dan eksport CSV", "15 gambar dan video YouTube", "Muzik latar daripada pautan YouTube", "Penjana mesej WhatsApp dengan pautan peribadi setiap tetamu"] },
      },
  },
  ae: {
      lang: "ar",
      htmlLang: "ar-AE",
      dir: "rtl",
      tag: "دعوات زفاف رقمية",
      h1: "دعوة زفاف أنيقة، جاهزة للمشاركة خلال يوم",
      sub: "تصاميم راقية مع تأكيد الحضور وسجل الضيوف والعد التنازلي والموسيقى وظرف هدايا رقمي. كل شيء باللغة العربية، يجهّزه فريقنا لكم.",
      ctaWa: "اطلب عبر واتساب",
      ctaPreview: "شاهد دعوة حقيقية",
      stepsTitle: "كيف تعمل الخدمة",
      steps: [
        { t: "اختاروا التصميم", d: "افتحوا أي تصميم أدناه وشاهدوه كما سيراه ضيوفكم." },
        { t: "أرسلوا بياناتكم", d: "الأسماء والتاريخ والمكان والصور عبر واتساب، ونتولى الباقي." },
        { t: "وافقوا وشاركوا", d: "نجهّز الدعوة وتراجعونها، ثم ترسلون رابطًا خاصًا لكل ضيف." },
      ],
      themesTitle: "اختاروا التصميم الذي يعجبكم",
      themesSub: "كل تصميم يُعرض بالعربية، مع أسماء وتفاصيل يمكن تغييرها.",
      preview: "معاينة",
      featuresTitle: "كل ما يحتاجه ضيوفكم",
      features: [
        "رابط خاص لكل ضيف مع اسمه على الغلاف",
        "تأكيد الحضور وسجل التهاني (باقة برو وتصاميم مينيمال)",
        "عد تنازلي واتجاهات الخريطة والإضافة إلى التقويم",
        "موسيقى خلفية من رابط يوتيوب",
        "ظرف هدايا رقمي مع بيانات الحساب ورمز QR",
        "صالحة لمدة 365 يومًا بعد التفعيل",
      ],
      pricingTitle: "الأسعار",
      pricingBody: "أسعار بسيطة بدفعة واحدة بالدرهم. تصاميم مينيمال مشمولة في باقة برو.",
      faqTitle: "أسئلة شائعة",
      faq: [
        { q: "هل يقرأ ضيوفي الدعوة بالعربية؟", a: "نعم. الأزرار والعناوين ونموذج الحضور والتواريخ كلها بالعربية مع اتجاه من اليمين إلى اليسار. النصوص التي تكتبونها تبقى كما كتبتموها." },
        { q: "كيف يتم الدفع؟", a: "نتفق معكم على طريقة الدفع عبر واتساب قبل البدء." },
        { q: "كم تستغرق؟", a: "عادةً خلال يوم عمل بعد استلام بياناتكم وصوركم." },
      ],
      waMessage: "مرحبًا Vowli، أرغب في طلب دعوة زفاف باللغة العربية.",
      footer: "Vowli · دعوات زفاف رقمية",
      name: "Layla", partner: "Omar",
      navTheme: "التصاميم", navHow: "كيف تعمل", navFeatures: "المزايا", navFaq: "الأسئلة",
      nameLabel: "اكتبوا اسميكما وسيتغير شكل الظرف أمامكم",
      bridePh: "العروس", groomPh: "العريس",
      demo: "شاهد نموذجًا", noCard: "لا دفع الآن. عاينوا أولًا ثم قرروا.",
      filters: { all: "الكل", lite: "لايت", pro: "برو", minimal: "مينيمال" },
      featured: "تصاميم مميزة", others: "المزيد من التصاميم", useTheme: "اختر التصميم", tapHint: "اضغط على تصميم لمعاينته",
      closeTitle: "شاهدوا اسميكما على الدعوة اليوم", closeSub: "المعاينة مجانية. ولا تدفعون إلا إذا أعجبتكم.",
      stepsHeading: "ثلاث خطوات من البداية حتى المشاركة",
      locale: "ar-AE-u-nu-latn",
      plans: {
        once: "دفعة واحدة · صالحة 365 يومًا",
        popular: "الأكثر طلبًا",
        addons: "إضافات اختيارية: تذاكر دخول برمز QR، تسليم خلال 24 ساعة، تعديلات إضافية. اسألونا عبر واتساب.",
        lite: { price: "AED 129", note: "بسيطة وأنيقة للمشاركة مع العائلة والأصدقاء.", items: ["صالحة لمدة 365 يومًا", "4 تصاميم لايت مع علامة Vowli صغيرة", "حتى 15 صورة في المعرض", "موسيقى خلفية من رابط يوتيوب", "مولّد رسائل واتساب مع رابط خاص لكل ضيف"] },
        pro: { price: "AED 229", note: "جميع تصاميم لايت وبرو ومينيمال، مع سجل الضيوف وتأكيد الحضور.", items: ["جميع تصاميم لايت وبرو ومينيمال بدون علامة Vowli", "سجل الضيوف وتأكيد الحضور مع الإشراف وتصدير CSV", "15 صورة وفيديو يوتيوب", "موسيقى خلفية من رابط يوتيوب", "مولّد رسائل واتساب مع رابط خاص لكل ضيف"] },
      },
  },
};

const COPY: Readonly<Record<Market, Copy>> = {
  ...COPY_BASE,
  us: {
    ...COPY_BASE.en,
    htmlLang: "en-US",
    locale: "en-US",
    pricingBody: "Simple one-time prices in US dollars. Minimalist themes are included in the Pro package.",
    faq: COPY_BASE.en.faq.map((f, k) =>
      k === 0
        ? { q: f.q, a: "Yes. The labels, buttons, RSVP form and dates are in American English. Text you write yourself stays as you wrote it." }
        : f,
    ),
    waMessage: "Hello Vowli, I would like to order a wedding invitation in English (US).",
    name: "Olivia", partner: "Ethan",
    plans: {
      ...COPY_BASE.en.plans,
      lite: { ...COPY_BASE.en.plans.lite, price: "$29" },
      pro: { ...COPY_BASE.en.plans.pro, price: "$49" },
    },
  },
  sg: {
    ...COPY_BASE.en,
    htmlLang: "en-SG",
    locale: "en-SG",
    pricingBody: "Simple one-time prices in Singapore dollars. Pay by card or PayNow. Minimalist themes are included in the Pro package.",
    waMessage: "Hello Vowli, I would like to order a wedding invitation in English (Singapore).",
    name: "Rachel", partner: "Daniel",
    plans: {
      ...COPY_BASE.en.plans,
      lite: { ...COPY_BASE.en.plans.lite, price: "S$15" },
      pro: { ...COPY_BASE.en.plans.pro, price: "S$27" },
    },
  },
};

const LANG_LINKS = [
  { href: "/", label: "ID" },
  { href: "/sg", label: "SG" },
  { href: "/my", label: "MY" },
] as const;

const FEATURED = ["jardin-ivoire", "lumiere-royale", "amethyst-dusk", "borealis-vow", "noir-and-petal", "sable-and-sand"];

type Filter = "all" | "lite" | "pro" | "minimal";

const BTN_PRIMARY =
  "inline-flex items-center justify-center h-11 px-6 rounded-pill bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors duration-150";
const BTN_SECONDARY =
  "inline-flex items-center justify-center h-11 px-6 rounded-pill border border-vowli-border bg-white text-vowli-ink text-sm font-semibold hover:border-vowli-ink transition-colors duration-150";
const BTN_WA =
  "inline-flex items-center justify-center h-11 px-6 rounded-pill bg-[#25D366] text-white text-sm font-bold hover:brightness-95 transition";

const FEATURE_ICONS: FeatureIcon[] = ["link", "book", "calendar", "music", "gift", "clock"];

export function MarketLanding({ market, whatsapp }: { market: Market; whatsapp: string }) {
  const c = COPY[market];
  const [bride, setBride] = useState(c.name);
  const [groom, setGroom] = useState(c.partner);
  const [filter, setFilter] = useState<Filter>("all");

  const cleanBride = bride.trim() || c.name;
  const cleanGroom = groom.trim() || c.partner;
  const coupleTitle = `${cleanBride} & ${cleanGroom}`;
  const waHref = (extra?: string) =>
    whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(extra ? `${c.waMessage} (${extra})` : c.waMessage)}` : null;
  const previewHref = (id: string) =>
    `/citra-dimas?theme=${encodeURIComponent(id)}&lang=${c.lang}&country=${market === "en" ? "uk" : market}&to=${encodeURIComponent(c.lang === "ar" ? "الضيف الكريم" : "Mr & Mrs Smith")}`;
  const dateLabel = new Intl.DateTimeFormat(c.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(2027, 5, 20)),
  );

  // Tanpa tema adat (Gold).
  const themes = useMemo(
    () =>
      THEME_LIST.filter((t) => {
        if (t.minTier === "gold") return false;
        if (filter === "all") return true;
        if (filter === "minimal") return t.category === "minimalis";
        if (filter === "lite") return t.minTier === "lite";
        return t.minTier === "pro" && t.category !== "minimalis";
      }),
    [filter],
  );
  const featuredThemes = useMemo(
    () => FEATURED.map((id) => themes.find((t) => t.id === id)).filter((t): t is (typeof themes)[number] => Boolean(t)),
    [themes],
  );
  const otherThemes = useMemo(() => themes.filter((t) => !FEATURED.includes(t.id)), [themes]);

  const featuredRef = useRef<HTMLDivElement | null>(null);
  const paused = useRef(false);
  const featuredCount = featuredThemes.length;
  useEffect(() => {
    const el = featuredRef.current;
    if (!el || featuredCount < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (paused.current || document.hidden) return;
      const dirSign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      const atEnd = Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 8;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      const cards = Array.from(el.children) as HTMLElement[];
      const next = cards.find((card) => {
        const pos = dirSign === 1 ? card.offsetLeft - el.offsetLeft : el.offsetLeft - card.offsetLeft;
        return pos > Math.abs(el.scrollLeft) + 8;
      });
      if (next) {
        const target = dirSign === 1 ? next.offsetLeft - el.offsetLeft : -(el.offsetLeft - next.offsetLeft);
        el.scrollTo({ left: target, behavior: "smooth" });
      }
    }, 3500);
    return () => window.clearInterval(timer);
  }, [featuredCount]);

  const FILTERS: ReadonlyArray<{ id: Filter; label: string }> = [
    { id: "all", label: c.filters.all },
    { id: "lite", label: c.filters.lite },
    { id: "pro", label: c.filters.pro },
    { id: "minimal", label: c.filters.minimal },
  ];

  return (
    <div lang={c.htmlLang} dir={c.dir} className="vowli-ui min-h-screen flex flex-col bg-vowli-ivory text-vowli-ink selection:bg-vowli-gold/30">
      <SocialProofToast lang={c.lang} />
      <header className="sticky top-0 z-50 bg-vowli-ivory/92 backdrop-blur border-b border-vowli-border">
        <div className="max-w-6xl mx-auto h-16 px-5 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Vowli" className="shrink-0" dir="ltr">
            <VowliLogo markSize={38} />
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-vowli-muted">
            {[
              { href: "#cara-kerja", label: c.navHow },
              { href: "#tema", label: c.navTheme },
              { href: "#fitur", label: c.navFeatures },
              { href: "#faq", label: c.navFaq },
            ].map((n) => (
              <a key={n.href} href={n.href} className="px-3.5 py-2 rounded-control hover:text-vowli-ink hover:bg-black/[0.04] transition-colors duration-150">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2" dir="ltr">
            <div className="flex items-center rounded-pill border border-vowli-border bg-white p-0.5 text-xs font-semibold">
              {LANG_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`h-8 px-2.5 inline-flex items-center rounded-pill ${l.href === `/${market}` ? "bg-vowli-ink text-white" : "text-vowli-muted hover:text-vowli-ink"}`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
            <Link
              href={`/${market}/login`}
              className="hidden sm:inline-flex h-10 px-4 items-center rounded-pill border border-vowli-border bg-white text-sm font-semibold text-vowli-ink hover:border-vowli-ink"
            >
              {market === "my" ? "Log masuk" : market === "ae" ? "دخول" : "Log in"}
            </Link>
            {waHref() && (
              <a href={waHref()!} className={`${BTN_WA} !h-10 !px-4`}>
                WhatsApp
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-5 pt-12 pb-16 sm:pt-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-vowli-gold-deep">
              <VowliMark size={22} />
              {c.tag}
            </p>
            <h1 className="font-editorial font-semibold text-[2.5rem] sm:text-6xl lg:text-[3.4rem] leading-[1.08] tracking-[-0.01em] mt-4 text-balance">
              {c.h1}
            </h1>
            <p className="text-base sm:text-lg text-vowli-muted leading-relaxed mt-5 max-w-lg">{c.sub}</p>

            <div className="mt-8 max-w-lg rounded-card bg-white border border-vowli-line p-4 shadow-sm">
              <label className="block text-xs font-semibold text-vowli-muted mb-2" htmlFor="mk-bride">
                {c.nameLabel}
              </label>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input
                  id="mk-bride"
                  type="text"
                  maxLength={14}
                  value={bride}
                  onChange={(e) => setBride(e.target.value)}
                  placeholder={c.bridePh}
                  aria-label={c.bridePh}
                  className="h-11 min-w-0 rounded-field border border-vowli-line bg-white px-3 text-sm font-semibold focus:border-vowli-royal focus:outline-none"
                />
                <span aria-hidden="true" className="font-editorial text-2xl text-vowli-gold">
                  &amp;
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={groom}
                  onChange={(e) => setGroom(e.target.value)}
                  placeholder={c.groomPh}
                  aria-label={c.groomPh}
                  className="h-11 min-w-0 rounded-field border border-vowli-line bg-white px-3 text-sm font-semibold focus:border-vowli-royal focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-6">
              {waHref() && (
                <a href={waHref()!} className={BTN_WA}>
                  {c.ctaWa}
                </a>
              )}
              <Link href={previewHref("jardin-ivoire")} className={BTN_SECONDARY}>
                {c.demo}
              </Link>
            </div>
            <p className="text-xs text-vowli-muted mt-3">{c.noCard}</p>
          </div>
          <div className="lg:col-span-6" dir="ltr">
            <EnvelopeShowcaseStage brideName={cleanBride} groomName={cleanGroom} lang={c.lang} />
          </div>
        </section>

        <section id="cara-kerja" className="border-y border-vowli-border bg-white scroll-mt-20">
          <div className="max-w-6xl mx-auto px-5 py-16 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight max-w-xl">{c.stepsHeading}</h2>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 mt-12">
              {c.steps.map((s, i) => (
                <li key={s.t}>
                  <span className="font-editorial text-5xl font-semibold text-vowli-gold vowli-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3 className="text-lg font-semibold mt-2">{s.t}</h3>
                  <p className="text-sm text-vowli-muted leading-relaxed mt-2">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="tema" className="max-w-6xl mx-auto px-5 py-16 sm:py-24 scroll-mt-20">
          <h2 className="text-3xl font-bold tracking-tight">{c.themesTitle}</h2>
          <p className="text-vowli-muted mt-2 max-w-xl">{c.themesSub}</p>
          <div role="group" className="flex flex-wrap gap-2 mt-6">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`h-9 px-4 rounded-pill text-sm font-semibold border transition-colors duration-150 cursor-pointer ${
                  filter === f.id
                    ? "bg-vowli-ink text-white border-vowli-ink"
                    : "bg-white text-vowli-muted border-vowli-border hover:border-vowli-ink hover:text-vowli-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {featuredThemes.length > 0 && (
            <>
              <h3 className="mt-10 text-sm font-semibold text-vowli-gold-deep">{c.featured}</h3>
              <div
                ref={featuredRef}
                onPointerEnter={() => (paused.current = true)}
                onPointerLeave={() => (paused.current = false)}
                onTouchStart={() => (paused.current = true)}
                onTouchEnd={() => window.setTimeout(() => (paused.current = false), 6000)}
                className="mt-3 -mx-5 px-5 sm:mx-0 sm:px-0 flex gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory scroll-px-5 sm:scroll-px-0 no-scrollbar pb-2"
              >
                {featuredThemes.map((theme) => {
                  const meta = THEME_CARD_META[theme.id] ?? THEME_CARD_META["moon-navy"]!;
                  const isLight = LIGHT_THEME_IDS.has(theme.id);
                  const order = waHref(theme.name);
                  return (
                    <article key={theme.id} className="group flex flex-col snap-start shrink-0 w-[74%] max-w-[320px] sm:max-w-none sm:w-[calc((100%-3rem)/3)]">
                      <div
                        className="relative aspect-[4/5] rounded-card overflow-hidden border border-vowli-border"
                        style={{ backgroundColor: theme.palettePreview.bg, color: theme.palettePreview.ink }}
                      >
                        {meta.sceneBg && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={meta.sceneBg} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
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
                        <span className="absolute top-3 left-3 z-10 h-6 px-2.5 inline-flex items-center rounded-pill text-xs font-semibold" style={{ backgroundColor: meta.pillBg, color: meta.pillText }}>
                          {TIER_LABEL[theme.minTier]}
                        </span>
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4 gap-3">
                          <div className="w-24 h-32 sm:w-28 sm:h-36 p-1 overflow-hidden rounded-t-full rounded-b-xl bg-white/25" style={{ border: meta.archBorder ?? "3px solid #D7BB83" }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={meta.photo} alt="" aria-hidden="true" loading="lazy" className="w-full h-full object-cover rounded-t-full rounded-b-lg" />
                          </div>
                          <div className="font-editorial text-xl sm:text-2xl font-semibold leading-tight" dir="ltr">{coupleTitle}</div>
                          <div className="text-xs font-medium opacity-85">{dateLabel}</div>
                        </div>
                      </div>
                      <h3 className="text-base font-semibold mt-3">{theme.name}</h3>
                      <div className="grid grid-cols-2 gap-2 mt-3">
                        <Link href={previewHref(theme.id)} className="inline-flex items-center justify-center h-10 rounded-control border border-vowli-border bg-white text-sm font-semibold hover:border-vowli-ink transition-colors duration-150">
                          {c.preview}
                        </Link>
                        <a href={order ?? "#"} className="inline-flex items-center justify-center h-10 rounded-control bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors duration-150">
                          {c.useTheme}
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {otherThemes.length > 0 && (
            <>
              <h3 className="mt-10 text-sm font-semibold text-vowli-gold-deep">
                {featuredThemes.length > 0 ? c.others : c.themesTitle} <span className="vowli-num text-vowli-muted font-medium">({otherThemes.length})</span>
              </h3>
              <div className="mt-3 grid grid-cols-2 min-[460px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {otherThemes.map((theme) => {
                  const meta = THEME_CARD_META[theme.id] ?? THEME_CARD_META["moon-navy"]!;
                  return (
                    <article key={theme.id} className="group flex flex-col min-w-0">
                      <Link href={previewHref(theme.id)} aria-label={`${c.preview} ${theme.name}`} className="vowli-ui relative block aspect-[3/4] rounded-control overflow-hidden border border-vowli-border" style={{ backgroundColor: theme.palettePreview.bg }}>
                        {meta.sceneBg && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={meta.sceneBg} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
                        )}
                        <span className="absolute top-1.5 left-1.5 h-5 px-2 inline-flex items-center rounded-pill text-[11px] font-semibold" style={{ backgroundColor: meta.pillBg, color: meta.pillText }}>
                          {TIER_LABEL[theme.minTier]}
                        </span>
                      </Link>
                      <h4 className="mt-2 text-[13px] sm:text-sm font-semibold leading-tight line-clamp-2" dir="ltr" style={{ textAlign: c.dir ? "right" : "left" }}>
                        {theme.name}
                      </h4>
                      <a href={waHref(theme.name) ?? "#"} className="mt-1 text-xs font-semibold text-vowli-gold-deep hover:text-vowli-ink underline-offset-2 hover:underline">
                        {c.useTheme}
                      </a>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>

        <section id="fitur" className="bg-white border-y border-vowli-border scroll-mt-20">
          <div className="max-w-6xl mx-auto px-5 py-16 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight max-w-xl">{c.featuresTitle}</h2>
            <FeatureCards items={c.features.map((f, i) => ({ title: f, icon: FEATURE_ICONS[i % FEATURE_ICONS.length]! }))} />
          </div>
        </section>

        <section id="harga" className="max-w-5xl mx-auto px-5 py-16 sm:py-24 scroll-mt-20">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-center">{c.pricingTitle}</h2>
          <p className="text-vowli-muted mt-3 max-w-lg mx-auto text-center">{c.pricingBody}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-10 items-stretch max-w-3xl mx-auto">
            {(
              [
                { key: "Lite", plan: c.plans.lite, featured: false },
                { key: "Pro", plan: c.plans.pro, featured: true },
              ] as const
            ).map(({ key, plan, featured }) => (
              <div
                key={key}
                className={`relative flex flex-col rounded-card p-6 bg-white border ${featured ? "border-vowli-ink shadow-lg" : "border-vowli-border"}`}
              >
                {featured && (
                  <span className="absolute -top-3 start-6 h-6 px-3 inline-flex items-center rounded-pill bg-vowli-ink text-white text-xs font-semibold">
                    {c.plans.popular}
                  </span>
                )}
                <h3 className="text-lg font-semibold">{key}</h3>
                <div className="mt-3 flex items-baseline gap-2" dir="ltr" style={{ justifyContent: c.dir ? "flex-end" : "flex-start" }}>
                  <span className="font-editorial text-5xl font-semibold vowli-num">{plan.price}</span>
                </div>
                <p className="text-xs text-vowli-muted mt-1">{c.plans.once}</p>
                <p className="text-sm text-vowli-muted mt-3 leading-relaxed">{plan.note}</p>
                <ul className="mt-5 space-y-2.5 text-sm flex-1">
                  {plan.items.map((it) => (
                    <li key={it} className="flex gap-2.5">
                      <span aria-hidden="true" className="text-vowli-gold-deep font-bold">✓</span>
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
                {waHref(key) && (
                  <a href={waHref(key)!} className={`${BTN_WA} mt-6 w-full`}>
                    {c.ctaWa}
                  </a>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-vowli-muted text-center mt-6 max-w-xl mx-auto">{c.plans.addons}</p>
        </section>

        <section id="faq" className="bg-white border-y border-vowli-border scroll-mt-20">
          <div className="max-w-3xl mx-auto px-5 py-16 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight">{c.faqTitle}</h2>
            <div className="mt-8 border-b border-vowli-border">
              {c.faq.map((f) => (
                <details key={f.q} className="group border-t border-vowli-border">
                  <summary className="flex items-center justify-between gap-4 min-h-14 py-3 cursor-pointer list-none text-base font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span aria-hidden="true" className="shrink-0 text-xl text-vowli-gold-deep transition-transform duration-200 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="text-sm text-vowli-muted leading-relaxed pb-5 max-w-xl">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-3xl mx-auto px-5 py-20 sm:py-28 text-center">
          <h2 className="font-editorial text-4xl sm:text-5xl font-semibold leading-[1.1] text-balance">{c.closeTitle}</h2>
          <p className="text-vowli-muted mt-4">{c.closeSub}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            {waHref() && (
              <a href={waHref()!} className={BTN_WA}>
                {c.ctaWa}
              </a>
            )}
            <Link href={previewHref("jardin-ivoire")} className={BTN_SECONDARY}>
              {c.demo}
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-vowli-ink text-vowli-ivory">
        <div className="max-w-6xl mx-auto px-5 py-10 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div dir="ltr">
            <VowliLogo tone="dark" markSize={34} />
          </div>
          <p className="text-white/70">{c.footer}</p>
          <a href={`/blog?lang=${market === "my" ? "ms" : "en"}`} className="text-white/80 underline">Blog</a>
        </div>
        <div className="border-t border-white/10">
          <p className="max-w-6xl mx-auto px-5 py-5 text-xs text-white/60 flex flex-wrap gap-x-4 gap-y-1">
            <span>© 2026 Vowli · vowli.art · v2026-12-12-b</span>
            <a href="/syarat-ketentuan?lang=en" className="underline">Terms &amp; Conditions</a>
            <a href="/kebijakan-privasi?lang=en" className="underline">Privacy Policy</a>
            <a href="/kebijakan-pengembalian?lang=en" className="underline">Refund Policy</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
