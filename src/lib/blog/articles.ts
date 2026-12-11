import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export type ArticleLang = "id" | "ms" | "en";

export interface ArticleSummary {
  slug: string;
  lang: ArticleLang;
  title: string;
  excerpt: string;
  cover_url: string | null;
  category: string;
  author: string;
  published_at: string;
}
export interface Article extends ArticleSummary {
  content_md: string;
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
}

export const LANG_LABEL: Record<ArticleLang, string> = { id: "Indonesia", ms: "Melayu", en: "English" };

export function parseLang(v: string | null | undefined): ArticleLang | null {
  return v === "id" || v === "ms" || v === "en" ? v : null;
}

const SUMMARY_COLS = "slug, lang, title, excerpt, cover_url, category, author, published_at";

/** Memakai klien admin di server supaya halaman publik tidak bergantung pada kunci anon; hanya artikel terbit yang dibaca. */
export async function listPublishedArticles(opts?: { lang?: ArticleLang | null; limit?: number }): Promise<ArticleSummary[]> {
  if (!isSupabaseConfigured()) return [];
  let q = createSupabaseAdminClient()
    .from("articles")
    .select(SUMMARY_COLS)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(opts?.limit ?? 60);
  if (opts?.lang) q = q.eq("lang", opts.lang);
  const { data } = await q;
  return (data ?? []) as ArticleSummary[];
}

export async function getPublishedArticle(slug: string): Promise<Article | null> {
  if (!isSupabaseConfigured() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const { data } = await createSupabaseAdminClient()
    .from("articles")
    .select(`${SUMMARY_COLS}, content_md, seo_title, seo_description, updated_at`)
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  return (data as Article | null) ?? null;
}

export function ctaFor(lang: ArticleLang): { href: string; label: string; text: string } {
  if (lang === "ms") return { href: "/my/start", label: "Cipta jemputan percuma", text: "Cipta jemputan perkahwinan digital anda dalam beberapa minit." };
  if (lang === "en") return { href: "/sg/start", label: "Create your invitation free", text: "Create your digital wedding invitation in minutes." };
  return { href: "/mulai", label: "Buat undangan gratis", text: "Buat undangan pernikahan digital Anda dalam hitungan menit." };
}

export function formatArticleDate(iso: string, lang: ArticleLang): string {
  const locale = lang === "ms" ? "ms-MY" : lang === "en" ? "en-GB" : "id-ID";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}
