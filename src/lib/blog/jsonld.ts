import type { Article, ArticleLang } from "@/lib/blog/articles";

/** Data terstruktur (JSON-LD) untuk halaman blog: Article, FAQPage, BreadcrumbList, dan Organization. */

export interface FaqItem {
  question: string;
  answer: string;
}

const ORG_NAME = "Vowli";
const FAQ_HEADING_RE = /faq|pertanyaan|soalan|frequently asked/i;
const DEFAULT_AUTHOR = "Tim Vowli";

/** Menghapus penanda Markdown agar teks bisa dipakai di JSON-LD. */
export function stripMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Mengambil pasangan tanya-jawab dari bagian FAQ: judul "##" yang memuat kata FAQ / Pertanyaan,
 * lalu setiap "###" yang berakhir tanda tanya menjadi pertanyaan, dan isi di bawahnya menjadi jawaban.
 * Hanya konten yang memang tampil di halaman yang dimasukkan, sesuai aturan Google untuk FAQPage.
 */
export function extractFaq(md: string, max = 10): FaqItem[] {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const items: FaqItem[] = [];
  let inFaq = false;
  let question: string | null = null;
  let answer: string[] = [];

  const flush = () => {
    if (question) {
      const a = stripMarkdown(answer.filter((l) => !/^\s*\|/.test(l)).join(" "));
      if (a) items.push({ question, answer: a.slice(0, 1200) });
    }
    question = null;
    answer = [];
  };

  for (const line of lines) {
    const h2 = /^#{1,2}\s+(.*)$/.exec(line);
    if (h2) {
      flush();
      inFaq = FAQ_HEADING_RE.test(h2[1] ?? "");
      continue;
    }
    if (!inFaq) continue;
    const h3 = /^###\s+(.*)$/.exec(line);
    if (h3) {
      flush();
      const q = stripMarkdown(h3[1] ?? "");
      question = q.endsWith("?") ? q : null;
      continue;
    }
    if (question) answer.push(line);
  }
  flush();
  return items.slice(0, max);
}

function organization(origin: string) {
  return {
    "@type": "Organization",
    "@id": `${origin}/#organization`,
    name: ORG_NAME,
    url: origin,
    logo: { "@type": "ImageObject", url: `${origin}/brand/vowli-mark.png` },
  };
}

const LOCALE: Record<ArticleLang, string> = { id: "id-ID", ms: "ms-MY", en: "en-GB" };

export function buildArticleJsonLd(a: Article, origin: string, faq: FaqItem[] = extractFaq(a.content_md)) {
  const url = `${origin}/blog/${a.slug}`;
  const org = organization(origin);
  const author =
    !a.author || a.author === DEFAULT_AUTHOR
      ? { "@type": "Organization", name: ORG_NAME, url: origin }
      : { "@type": "Person", name: a.author };
  const description = (a.seo_description || a.excerpt || "").trim();
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: (a.seo_title || a.title).slice(0, 110),
      ...(description ? { description } : {}),
      ...(a.cover_url ? { image: a.cover_url.startsWith("/") ? `${origin}${a.cover_url}` : a.cover_url } : {}),
      datePublished: a.published_at,
      dateModified: a.updated_at || a.published_at,
      inLanguage: LOCALE[a.lang],
      articleSection: a.category,
      author,
      publisher: { "@id": org["@id"] },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Vowli", item: origin },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${origin}/blog` },
        { "@type": "ListItem", position: 3, name: a.title, item: url },
      ],
    },
    org,
  ];
  if (faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

export function buildBlogIndexJsonLd(origin: string) {
  const org = organization(origin);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${origin}/blog#blog`,
        name: "Blog Vowli",
        url: `${origin}/blog`,
        inLanguage: "id-ID",
        publisher: { "@id": org["@id"] },
      },
      org,
    ],
  };
}

/** Serialisasi aman untuk <script type="application/ld+json">: "<" di-escape agar tidak bisa menutup tag script. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
