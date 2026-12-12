import Link from "next/link";
import { BlogShell } from "@/app/blog/BlogShell";
import { LEGAL_UPDATED, LEGAL_UPDATED_EN, type Lang, type LegalDoc } from "@/lib/legal/content";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";

const NAV: ReadonlyArray<{ href: string; id: string; en: string }> = [
  { href: "/syarat-ketentuan", id: "Syarat & Ketentuan", en: "Terms & Conditions" },
  { href: "/kebijakan-privasi", id: "Kebijakan Privasi", en: "Privacy Policy" },
  { href: "/kebijakan-pengembalian", id: "Pengembalian Dana", en: "Refund Policy" },
];

export function parseLegalLang(v: string | string[] | undefined): Lang {
  return (Array.isArray(v) ? v[0] : v) === "en" ? "en" : "id";
}

export function LegalPage({ doc, lang, path }: { doc: Record<Lang, LegalDoc>; lang: Lang; path: string }) {
  const d = doc[lang];
  const wa = getAdminWhatsappNumber();
  return (
    <BlogShell>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="flex gap-2 text-xs">
          <Link href={path} className={`rounded-full border px-3 py-1 ${lang === "id" ? "bg-black text-white" : ""}`}>Indonesia</Link>
          <Link href={`${path}?lang=en`} className={`rounded-full border px-3 py-1 ${lang === "en" ? "bg-black text-white" : ""}`}>English</Link>
        </div>
        <h1 className="mt-5 text-3xl font-bold">{d.title}</h1>
        <p className="mt-1 text-sm text-black/60">{lang === "en" ? `Last updated: ${LEGAL_UPDATED_EN}` : `Terakhir diperbarui: ${LEGAL_UPDATED}`}</p>
        <p className="mt-5 leading-relaxed">{d.intro}</p>
        {d.sections.map((s) => (
          <section key={s.h} className="mt-7">
            <h2 className="text-lg font-semibold">{s.h}</h2>
            {s.p.map((t) => (
              <p key={t} className="mt-2 leading-relaxed text-black/80">{t}</p>
            ))}
          </section>
        ))}
        <section className="mt-9 rounded-xl border border-black/10 bg-white p-5 text-sm">
          <h2 className="font-semibold">{lang === "en" ? "Contact" : "Kontak"}</h2>
          <p className="mt-1">Vowli Art · vowli.art</p>
          <p className="mt-1">
            {lang === "en" ? "Support email" : "Email dukungan"}:{" "}
            <a className="underline" href="mailto:support.vowli@gmail.com">support.vowli@gmail.com</a>
          </p>
          {wa ? (
            <p className="mt-1">
              WhatsApp: <a className="underline" href={`https://wa.me/${wa}`}>+{wa}</a>
            </p>
          ) : null}
        </section>
        <nav className="mt-8 flex flex-wrap gap-4 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={lang === "en" ? `${n.href}?lang=en` : n.href} className="underline">
              {lang === "en" ? n.en : n.id}
            </Link>
          ))}
        </nav>
      </main>
    </BlogShell>
  );
}
