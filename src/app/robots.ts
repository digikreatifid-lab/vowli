import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "https://vowli.art").replace(/\/+$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/builder", "/dashboard", "/reseller", "/checkout", "/scan", "/preview", "/auth", "/atur-password", "/lupa-password"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
