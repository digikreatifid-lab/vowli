import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildMetaCatalogCsv, type CatalogProduct } from "@/lib/catalog/products";
import { THEME_LIST } from "@/themes/registry";

const sample: CatalogProduct = {
  id: "autumn-mist",
  title: 'Undangan "Digital" Autumn Mist',
  description: "Baris satu,\nbaris dua",
  tier: "pro",
  tierLabel: "Pro",
  priceIdr: 99000,
  imagePath: "/katalog/autumn-mist.jpg",
  pagePath: "/katalog/autumn-mist",
  group: "Klasik",
};

describe("katalog Meta", () => {
  it("CSV memuat kolom wajib Meta dan meng-escape koma, kutip, baris baru", () => {
    const csv = buildMetaCatalogCsv([sample]);
    const [head, row] = csv.trim().split("\n");
    for (const col of ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand"]) {
      expect(head!.split(",")).toContain(col);
    }
    expect(row).toContain('"Undangan ""Digital"" Autumn Mist"');
    expect(row).toContain("99000 IDR");
    expect(row).toContain("in stock,new");
    expect(csv.trim().split("\n")).toHaveLength(2);
  });

  it("setiap tema punya gambar katalog JPG di public/katalog", () => {
    for (const t of THEME_LIST) {
      expect(fs.existsSync(path.join(process.cwd(), "public/katalog", `${t.id}.jpg`)), t.id).toBe(true);
    }
  });

  it("slug katalog dan feed dicadangkan agar tidak dipakai customer", async () => {
    const { RESERVED_SLUGS } = await import("@/lib/constants");
    expect(RESERVED_SLUGS.has("katalog")).toBe(true);
    expect(RESERVED_SLUGS.has("feed")).toBe(true);
  });
});
