import React from "react";
(globalThis as unknown as { React: typeof React }).React = React;
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement, Fragment } from "react";
import { slugify, articleInputSchema } from "@/lib/blog/schema";

const { renderMarkdown, safeUrl, safeImageUrl } = await import("@/lib/blog/markdown");
const html = (md: string) => renderToStaticMarkup(createElement(Fragment, null, ...renderMarkdown(md)));

describe("blog markdown", () => {
  it("tidak menghasilkan tag script atau tautan javascript", () => {
    const out = html("<script>alert(1)</script>\n\n[klik](javascript:alert(1))");
    expect(out).not.toContain("<script");
    expect(out).not.toContain("javascript:");
  });
  it("menolak gambar data: dan menerima https", () => {
    expect(safeImageUrl("data:image/svg+xml;base64,AAA")).toBeNull();
    expect(safeImageUrl("https://media.vowli.art/blog/a.webp")).not.toBeNull();
    expect(safeUrl("javascript:alert(1)")).toBeNull();
  });
  it("menampilkan judul dan teks tebal", () => {
    const out = html("## Halo\n\n**tebal**");
    expect(out).toContain("<h2");
    expect(out).toContain("<strong>tebal</strong>");
  });
});

describe("blog schema", () => {
  it("slugify merapikan judul", () => {
    expect(slugify("Tips Undangan Digital 2026!")).toBe("tips-undangan-digital-2026");
  });
  it("menolak slug tidak valid dan sampul berbahaya", () => {
    const base = { slug: "ok-slug", lang: "id", title: "Judul", status: "draft" };
    expect(articleInputSchema.safeParse(base).success).toBe(true);
    expect(articleInputSchema.safeParse({ ...base, slug: "Slug Salah" }).success).toBe(false);
    expect(articleInputSchema.safeParse({ ...base, cover_url: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("blog tabel Markdown", () => {
  const md = "Perbandingan:\n\n| Paket | Harga |\n| :--- | ---: |\n| Lite | Rp49.000 |\n| Pro | **Rp99.000** |\n\nSetelah tabel.";
  it("merender tabel dengan header, baris, dan perataan", () => {
    const out = html(md);
    expect(out).toContain("<table");
    expect(out).toContain('<th scope="col"');
    expect(out).toContain("text-right");
    expect(out).toContain("<strong>Rp99.000</strong>");
    expect(out).toContain("Setelah tabel.");
  });
  it("tidak menganggap teks dengan | biasa sebagai tabel dan tetap aman", () => {
    expect(html("a | b")).not.toContain("<table");
    expect(html("| <script>x</script> | b |\n| --- | --- |\n| 1 | 2 |")).not.toContain("<script");
  });
});

describe("blog JSON-LD", () => {
  it("extractFaq mengambil pertanyaan di bawah bagian FAQ saja", async () => {
    const { extractFaq } = await import("@/lib/blog/jsonld");
    const md = "## Isi\n\n### Apa itu?\n\nBukan FAQ.\n\n## Pertanyaan yang sering muncul\n\n### Berapa harganya?\n\nMulai **Rp49.000**.\n\n### Bukan pertanyaan\n\nabaikan\n\n## Penutup\n\nSelesai.";
    expect(extractFaq(md)).toEqual([{ question: "Berapa harganya?", answer: "Mulai Rp49.000." }]);
  });
  it("buildArticleJsonLd memuat Article, Breadcrumb, Organization, dan FAQPage bila ada FAQ", async () => {
    const { buildArticleJsonLd, serializeJsonLd } = await import("@/lib/blog/jsonld");
    const base = {
      slug: "tes", lang: "id" as const, title: "Judul", excerpt: "Ringkas", cover_url: "/blog/a.webp", category: "Tips",
      author: "Tim Vowli", published_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-05T00:00:00Z", seo_title: null, seo_description: null,
      content_md: "## FAQ\n\n### Apakah gratis?\n\nYa.",
    };
    const g = buildArticleJsonLd(base, "https://vowli.art")["@graph"] as Array<Record<string, unknown>>;
    const types = g.map((n) => n["@type"]);
    expect(types).toEqual(["Article", "BreadcrumbList", "Organization", "FAQPage"]);
    expect(g[0]).toMatchObject({ dateModified: "2026-12-05T00:00:00Z", image: "https://vowli.art/blog/a.webp", inLanguage: "id-ID" });
    const noFaq = buildArticleJsonLd({ ...base, content_md: "Tanpa faq" }, "https://vowli.art")["@graph"] as Array<Record<string, unknown>>;
    expect(noFaq.map((n) => n["@type"])).not.toContain("FAQPage");
    expect(serializeJsonLd({ t: "</script><b>" })).not.toContain("</script>");
  });
});

describe("robots untuk crawler AI", () => {
  it("mengizinkan crawler AI utama secara eksplisit dan tetap menutup halaman privat", async () => {
    const { default: robots, AI_CRAWLERS } = await import("@/app/robots");
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const agents = rules.flatMap((x) => (Array.isArray(x.userAgent) ? x.userAgent : [x.userAgent]));
    for (const bot of ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) expect(agents).toContain(bot);
    expect(AI_CRAWLERS.length).toBeGreaterThanOrEqual(5);
    for (const rule of rules) {
      expect(rule.allow).toBe("/");
      expect(rule.disallow).toEqual(expect.arrayContaining(["/admin", "/api/", "/dashboard"]));
    }
  });
});

describe("blog JSON-LD di dalam <script>", () => {
  it("tetap JSON valid setelah dirender React dan tidak bisa menutup tag script", async () => {
    const { serializeJsonLd } = await import("@/lib/blog/jsonld");
    const data = { name: 'Dia bilang "halo" </script><img src=x onerror=alert(1)>' };
    const out = renderToStaticMarkup(createElement("script", { type: "application/ld+json" }, serializeJsonLd(data)));
    const inner = out.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
    expect(inner).not.toContain("</script>");
    expect(JSON.parse(inner)).toEqual(data);
  });
});
