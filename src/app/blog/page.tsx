import type { Metadata } from "next";
import Link from "next/link";
import { LANG_LABEL, formatArticleDate, listPublishedArticles, parseLang } from "@/lib/blog/articles";
import { buildBlogIndexJsonLd, serializeJsonLd } from "@/lib/blog/jsonld";
import { BlogShell } from "./BlogShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog Vowli: tips undangan pernikahan digital",
  description: "Tips, panduan, dan inspirasi undangan pernikahan digital dari Vowli.",
  alternates: { canonical: "/blog" },
  openGraph: { title: "Blog Vowli", description: "Tips, panduan, dan inspirasi undangan pernikahan digital.", url: "/blog", type: "website" },
};

export default async function BlogIndex({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const sp = await searchParams;
  const lang = parseLang(sp.lang);
  const articles = await listPublishedArticles({ lang });
  return (
    <BlogShell>
      <script type="application/ld+json">{serializeJsonLd(buildBlogIndexJsonLd((process.env.NEXT_PUBLIC_APP_URL || "https://vowli.art").replace(/\/+$/, "")))}</script>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl sm:text-4xl font-bold">Blog Vowli</h1>
        <p className="mt-2 text-black/70 max-w-2xl">Tips, panduan, dan inspirasi untuk undangan pernikahan digital Anda.</p>
        <div className="mt-6 flex flex-wrap gap-2 text-xs">
          {([null, "id", "ms", "en"] as const).map((l) => (
            <Link
              key={l ?? "all"}
              href={l ? `/blog?lang=${l}` : "/blog"}
              className={`px-3 py-1.5 rounded-full border ${lang === l ? "bg-[#1b1b1b] text-white border-[#1b1b1b]" : "bg-white border-black/15"}`}
            >
              {l ? LANG_LABEL[l] : "Semua bahasa"}
            </Link>
          ))}
        </div>

        {articles.length === 0 ? (
          <p className="mt-12 p-8 rounded-2xl border border-dashed border-black/20 text-center text-sm text-black/60">
            Belum ada artikel. Segera hadir.
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <article key={a.slug} className="rounded-2xl bg-white border border-black/10 overflow-hidden flex flex-col">
                <Link href={`/blog/${a.slug}`} className="block">
                  {a.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.cover_url} alt="" loading="lazy" className="w-full aspect-[16/9] object-cover" />
                  ) : (
                    <div className="w-full aspect-[16/9] bg-gradient-to-br from-[#efe4cc] to-[#f8f1e3]" />
                  )}
                </Link>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-[11px] uppercase tracking-wide text-[#7a5b1f] font-semibold">{a.category}</div>
                  <h2 className="mt-1 text-lg font-bold leading-snug">
                    <Link href={`/blog/${a.slug}`}>{a.title}</Link>
                  </h2>
                  {a.excerpt && <p className="mt-2 text-sm text-black/70 line-clamp-3">{a.excerpt}</p>}
                  <div className="mt-auto pt-3 text-xs text-black/50">{formatArticleDate(a.published_at, a.lang)} · {LANG_LABEL[a.lang]}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </BlogShell>
  );
}
