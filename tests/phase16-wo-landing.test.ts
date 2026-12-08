import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RESERVED_SLUGS } from "@/lib/constants";

describe("Fase 16 — halaman landing WO", () => {
  const root = process.cwd();
  const sql = fs.readFileSync(path.join(root, "supabase/migrations/20261208000039_wo_landing.sql"), "utf8");

  it("migration 39 menambah kolom landing tanpa membuka hak ubah kolom ke user", () => {
    expect(sql).toContain("landing_slug");
    expect(sql).toContain("reseller_profiles_landing_slug_uidx");
    expect(sql).not.toMatch(/grant\s+update[^;]*landing/i);
  });

  it("memesan alamat /w agar tidak bentrok dengan slug undangan", () => {
    expect(RESERVED_SLUGS.has("w")).toBe(true);
  });

  it("halaman publik membaca lewat server (tanpa membuka tabel ke anon) dan menolak halaman nonaktif", () => {
    const page = fs.readFileSync(path.join(root, "src/app/w/[slug]/page.tsx"), "utf8");
    expect(page).toContain("createSupabaseAdminClient");
    expect(page).toContain("landing_enabled");
    expect(page).toContain("notFound()");
  });

  it("API landing hanya untuk akun WO dan mengecek slug cadangan", () => {
    const api = fs.readFileSync(path.join(root, "src/app/api/reseller/landing/route.ts"), "utf8");
    expect(api).toContain("NOT_RESELLER");
    expect(api).toContain("RESERVED_SLUGS");
  });
});
