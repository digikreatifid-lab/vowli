import type { MetadataRoute } from "next";

/** Halaman aplikasi yang tidak boleh diindeks atau dibaca crawler mana pun. */
const PRIVATE_PATHS = ["/api/", "/admin", "/builder", "/dashboard", "/reseller", "/checkout", "/scan", "/preview", "/auth", "/atur-password", "/lupa-password"];

/**
 * Crawler AI yang dengan sengaja diizinkan agar artikel blog dan halaman publik bisa dikutip
 * mesin jawab AI. Setiap bot ditulis eksplisit karena sebagian crawler hanya membaca grup namanya sendiri.
 */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
] as const;

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "https://vowli.art").replace(/\/+$/, "");
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: [...AI_CRAWLERS], allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
