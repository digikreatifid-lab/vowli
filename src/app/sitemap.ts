import type { MetadataRoute } from "next";
import { THEME_LIST } from "@/themes/registry";
import { listPublishedArticles } from "@/lib/blog/articles";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "https://vowli.art").replace(/\/+$/, "");
  const articles = await listPublishedArticles({ limit: 500 });
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/my`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/sg`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/katalog`, changeFrequency: "weekly", priority: 0.8 },
    ...THEME_LIST.map((t) => ({ url: `${base}/katalog/${t.id}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${base}/syarat-ketentuan`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/kebijakan-privasi`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/kebijakan-pengembalian`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/blog`, changeFrequency: "daily", priority: 0.7 },
    ...articles.map((a) => ({
      url: `${base}/blog/${a.slug}`,
      lastModified: a.published_at,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
