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

describe("blog tabel", () => {
  it("merender tabel Markdown", () => {
    const out = html("| A | B |\n| --- | --- |\n| 1 | **2** |");
    expect(out).toContain("<table");
    expect(out).toContain("<th");
    expect(out).toContain("<strong>2</strong>");
  });
});
