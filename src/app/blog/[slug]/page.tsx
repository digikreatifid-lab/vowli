import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LANG_LABEL, ctaFor, formatArticleDate, getPublishedArticle, listPublishedArticles } from "@/lib/blog/articles";
import { buildArticleJsonLd, serializeJsonLd } from "@/lib/blog/jsonld";
import { readingMinutes, renderMarkdown, safeImageUrl } from "@/lib/blog/markdown";
import { BlogShell } from "../BlogShell";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

function origin(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://vowli.art").replace(/\/+$/, "");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getPublishedArticle(slug);
  if (!a) return { title: "Artikel tidak ditemukan", robots: { index: false } };
  const title = a.seo_title || a.title;
  const description = a.seo_description || a.excerpt || undefined;
  const cover = a.cover_url ? safeImageUrl(a.cover_url) : null;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${a.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      url: `/blog/${a.slug}`,
      publishedTime: a.published_at,
      modifiedTime: a.updated_at,
      authors: [a.author],
      ...(cover ? { images: [cover] } : {}),
    },
    twitter: { card: cover ? "summary_large_image" : "summary", title, description },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const a = await getPublishedArticle(slug);
  if (!a) notFound();
  const related = (await listPublishedArticles({ lang: a.lang, limit: 4 })).filter((r) => r.slug !== a.slug).slice(0, 3);
  const cta = ctaFor(a.lang);
  const cover = a.cover_url ? safeImageUrl(a.cover_url) : null;
  const jsonLd = buildArticleJsonLd({ ...a, cover_url: cover }, origin());
  const updatedDay = a.updated_at?.slice(0, 10);
  const showUpdated = Boolean(updatedDay) && updatedDay !== a.published_at.slice(0, 10);

  return (
    <BlogShell>
      {/* Teks anak <script> tidak di-escape React; serializeJsonLd sudah meng-escape "<" sehingga tag tidak bisa ditutup dari dalam. */}
      <script type="application/ld+json">{serializeJsonLd(jsonLd)}</script>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <nav className="text-xs text-black/60">
          <Link href="/blog" className="underline">Blog</Link> / {a.category}
        </nav>
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold leading-tight">{a.title}</h1>
        <div className="mt-3 text-xs text-black/60">
          {formatArticleDate(a.published_at, a.lang)} · {a.author} · {readingMinutes(a.content_md)} min · {LANG_LABEL[a.lang]}
          {showUpdated && <> · Diperbarui {formatArticleDate(a.updated_at, a.lang)}</>}
        </div>
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={a.title} className="mt-6 w-full rounded-2xl aspect-[16/9] object-cover" />
        )}
        <article className="mt-6 text-[17px]">{renderMarkdown(a.content_md)}</article>

        <aside className="mt-12 p-6 rounded-2xl bg-white border border-black/10 text-center">
          <p className="font-semibold">{cta.text}</p>
          <Link href={cta.href} className="mt-3 inline-block px-5 py-2.5 rounded-full bg-[#1b1b1b] text-white text-sm font-semibold">
            {cta.label}
          </Link>
        </aside>

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-bold">Baca juga</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/blog/${r.slug}`} className="underline underline-offset-2">{r.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </BlogShell>
  );
}
