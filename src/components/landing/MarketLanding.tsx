import Link from "next/link";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { TIER_LABEL } from "@/lib/tiers";
import { THEME_REGISTRY } from "@/themes/registry";
import type { GuestLang } from "@/lib/i18n/guest";

/**
 * Halaman depan khusus pasar luar negeri (/en, /my). Pesanan masuk lewat WhatsApp lalu admin
 * membuatkan undangan lewat "Pesanan Cepat". Harga sengaja belum ditampilkan sampai pemilik
 * menetapkannya di MARKETS[...].prices.
 */
type Market = "en" | "my" | "ae";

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
}

const MARKETS: Readonly<Record<Market, { copy: Copy; waEnv: string; prices: Readonly<Record<string, string>> | null }>> = {
  en: {
    waEnv: "NEXT_PUBLIC_WHATSAPP_EN",
    prices: null,
    copy: {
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
        "RSVP and guestbook with wishes",
        "Countdown, map directions and add-to-calendar",
        "Background music from a YouTube link",
        "Digital gift envelope with bank details and QR",
        "Valid for 365 days after activation",
      ],
      pricingTitle: "Pricing",
      pricingBody: "Packages depend on the theme and the features you choose. Message us and we will send the current prices.",
      faqTitle: "Questions",
      faq: [
        { q: "Can my guests read it in English?", a: "Yes. The labels, buttons, RSVP form and dates are in British English. Text you write yourself stays as you wrote it." },
        { q: "How do I pay?", a: "We confirm the payment method with you on WhatsApp before we start." },
        { q: "How long does it take?", a: "Usually within one working day after we receive your details and photos." },
      ],
      waMessage: "Hello Vowli, I would like to order a wedding invitation in English.",
      footer: "Vowli · digital wedding invitations",
    },
  },
  my: {
    waEnv: "NEXT_PUBLIC_WHATSAPP_MY",
    prices: null,
    copy: {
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
        "RSVP dan buku tetamu dengan ucapan",
        "Kiraan detik, arah peta dan simpan ke kalendar",
        "Muzik latar daripada pautan YouTube",
        "Sampul hadiah digital dengan butiran bank dan kod QR",
        "Sah selama 365 hari selepas pengaktifan",
      ],
      pricingTitle: "Harga",
      pricingBody: "Pakej bergantung pada tema dan ciri yang dipilih. Hubungi kami dan kami akan hantar harga terkini.",
      faqTitle: "Soalan lazim",
      faq: [
        { q: "Adakah tetamu boleh membacanya dalam Bahasa Melayu?", a: "Ya. Label, butang, borang RSVP dan tarikh dalam Bahasa Melayu. Teks yang anda taip sendiri kekal seperti yang ditulis." },
        { q: "Bagaimana cara pembayaran?", a: "Kami sahkan kaedah pembayaran bersama anda melalui WhatsApp sebelum bermula." },
        { q: "Berapa lama tempohnya?", a: "Biasanya dalam satu hari bekerja selepas kami terima maklumat dan gambar anda." },
      ],
      waMessage: "Hai Vowli, saya ingin menempah jemputan kahwin dalam Bahasa Melayu.",
      footer: "Vowli · jemputan kahwin digital",
    },
  },
  ae: {
    waEnv: "NEXT_PUBLIC_WHATSAPP_AE",
    prices: null,
    copy: {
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
        "تأكيد الحضور وسجل التهاني",
        "عد تنازلي واتجاهات الخريطة والإضافة إلى التقويم",
        "موسيقى خلفية من رابط يوتيوب",
        "ظرف هدايا رقمي مع بيانات الحساب ورمز QR",
        "صالحة لمدة 365 يومًا بعد التفعيل",
      ],
      pricingTitle: "الأسعار",
      pricingBody: "تعتمد الباقات على التصميم والمزايا المختارة. راسلونا وسنرسل لكم الأسعار الحالية.",
      faqTitle: "أسئلة شائعة",
      faq: [
        { q: "هل يقرأ ضيوفي الدعوة بالعربية؟", a: "نعم. الأزرار والعناوين ونموذج الحضور والتواريخ كلها بالعربية مع اتجاه من اليمين إلى اليسار. النصوص التي تكتبونها تبقى كما كتبتموها." },
        { q: "كيف يتم الدفع؟", a: "نتفق معكم على طريقة الدفع عبر واتساب قبل البدء." },
        { q: "كم تستغرق؟", a: "عادةً خلال يوم عمل بعد استلام بياناتكم وصوركم." },
      ],
      waMessage: "مرحبًا Vowli، أرغب في طلب دعوة زفاف باللغة العربية.",
      footer: "Vowli · دعوات زفاف رقمية",
    },
  },
};

const THEMES = ["jardin-ivoire", "amethyst-dusk", "borealis-vow", "noir-and-petal", "sable-and-sand", "keraton-kencana"] as const;

export function MarketLanding({ market }: { market: Market }) {
  const cfg = MARKETS[market];
  const c = cfg.copy;
  const wa = (process.env[cfg.waEnv] ?? "").replace(/[^0-9]/g, "") || getAdminWhatsappNumber();
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(c.waMessage)}` : null;
  const previewHref = (id: string) => `/citra-dimas?theme=${encodeURIComponent(id)}&lang=${c.lang}&to=${c.lang === "ar" ? "%D8%A7%D9%84%D8%B6%D9%8A%D9%81+%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85" : "Mr+%26+Mrs+Smith"}`;

  return (
    <div lang={c.htmlLang} dir={c.dir} className="min-h-screen bg-[#FAF8F4] text-vowli-ink">
      <header className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
        <span className="font-editorial text-2xl font-semibold tracking-wide">Vowli</span>
        {waHref && (
          <a href={waHref} className="h-10 px-5 inline-flex items-center rounded-pill bg-vowli-ink text-white text-sm font-semibold">
            WhatsApp
          </a>
        )}
      </header>

      <main>
        <section className="max-w-5xl mx-auto px-5 pt-10 pb-14 sm:pt-16">
          <p className="text-sm font-semibold text-vowli-gold-deep">{c.tag}</p>
          <h1 className="font-editorial text-4xl sm:text-6xl font-semibold leading-[1.08] mt-3 max-w-2xl">{c.h1}</h1>
          <p className="text-base sm:text-lg text-vowli-muted mt-5 max-w-xl leading-relaxed">{c.sub}</p>
          <div className="flex flex-wrap gap-3 mt-8">
            {waHref && (
              <a href={waHref} className="h-12 px-7 inline-flex items-center rounded-pill bg-[#25D366] text-white font-bold">
                {c.ctaWa}
              </a>
            )}
            <Link href={previewHref("jardin-ivoire")} className="h-12 px-7 inline-flex items-center rounded-pill border border-vowli-border bg-white font-semibold">
              {c.ctaPreview}
            </Link>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-5 py-12">
          <h2 className="text-2xl font-bold">{c.stepsTitle}</h2>
          <ol className="grid sm:grid-cols-3 gap-4 mt-6">
            {c.steps.map((s, i) => (
              <li key={s.t} className="rounded-card bg-white border border-vowli-border p-5">
                <span className="text-sm font-bold text-vowli-gold-deep">{i + 1}</span>
                <h3 className="font-semibold mt-1">{s.t}</h3>
                <p className="text-sm text-vowli-muted mt-1.5 leading-relaxed">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="max-w-5xl mx-auto px-5 py-12">
          <h2 className="text-2xl font-bold">{c.themesTitle}</h2>
          <p className="text-vowli-muted mt-2">{c.themesSub}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5 mt-6">
            {THEMES.map((id) => {
              const theme = THEME_REGISTRY[id];
              if (!theme) return null;
              return (
                <Link key={id} href={previewHref(id)} className="group block">
                  <div className="relative aspect-[3/4] rounded-card overflow-hidden border border-vowli-border bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/themes/${id}/scene.webp`} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                    <span className="absolute top-2 left-2 h-6 px-2.5 inline-flex items-center rounded-pill bg-white/90 text-xs font-semibold">
                      {TIER_LABEL[theme.minTier]}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">{theme.name}</span>
                    <span className="text-xs font-semibold text-vowli-gold-deep">{c.preview} →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="bg-white border-y border-vowli-border">
          <div className="max-w-5xl mx-auto px-5 py-12">
            <h2 className="text-2xl font-bold">{c.featuresTitle}</h2>
            <ul className="grid sm:grid-cols-2 gap-x-10 mt-5">
              {c.features.map((f) => (
                <li key={f} className="py-3 border-t border-vowli-border text-sm leading-relaxed">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-5 py-12">
          <h2 className="text-2xl font-bold">{c.pricingTitle}</h2>
          <p className="text-vowli-muted mt-2 max-w-lg">{c.pricingBody}</p>
          {waHref && (
            <a href={waHref} className="mt-5 h-12 px-7 inline-flex items-center rounded-pill bg-[#25D366] text-white font-bold">
              {c.ctaWa}
            </a>
          )}
        </section>

        <section className="max-w-3xl mx-auto px-5 pb-16">
          <h2 className="text-2xl font-bold">{c.faqTitle}</h2>
          <dl className="mt-4">
            {c.faq.map((f) => (
              <div key={f.q} className="py-4 border-t border-vowli-border">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="text-sm text-vowli-muted mt-1.5 leading-relaxed">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-vowli-border py-6 text-center text-xs text-vowli-muted">{c.footer}</footer>
    </div>
  );
}
