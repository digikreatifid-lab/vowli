import { z } from "zod";
import { safeImageUrl } from "@/lib/blog/markdown";

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const articleInputSchema = z.object({
  slug: z.string().trim().min(3).max(90).regex(SLUG_RE, "Alamat artikel hanya huruf kecil, angka, dan tanda hubung."),
  lang: z.enum(["id", "ms", "en"]),
  title: z.string().trim().min(3).max(160),
  excerpt: z.string().trim().max(400).default(""),
  content_md: z.string().max(120_000).default(""),
  cover_url: z
    .string()
    .trim()
    .max(600)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || safeImageUrl(v) !== null, "Alamat gambar sampul tidak valid."),
  category: z.string().trim().min(1).max(40).default("Tips"),
  author: z.string().trim().min(1).max(60).default("Tim Vowli"),
  seo_title: optionalText(70),
  seo_description: optionalText(200),
  status: z.enum(["draft", "published"]),
});

/** Masukan dari Agent Zoey: sama dengan panel admin, tetapi tanpa `status` (selalu draf). */
export const zoeyDraftSchema = articleInputSchema.omit({ status: true }).extend({
  /** true = terbitkan (butuh ZOEY_AUTO_PUBLISH=true di server). Bawaan: tetap draf. */
  publish: z.boolean().default(false),
  /** Jadwal tayang (ISO 8601). Kosong = tayang sekarang. Maksimal 60 hari ke depan. */
  publish_at: z.string().datetime({ offset: true }).optional(),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;
