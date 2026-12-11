"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { renderMarkdown } from "@/lib/blog/markdown";
import { htmlToMarkdown } from "@/lib/blog/htmlToMarkdown";
import { slugify } from "@/lib/blog/schema";
import { compressImageToWebP } from "@/lib/media/compress";

type Lang = "id" | "ms" | "en";
interface Article {
  id: string;
  slug: string;
  lang: Lang;
  title: string;
  excerpt: string;
  content_md: string;
  cover_url: string | null;
  category: string;
  author: string;
  seo_title: string | null;
  seo_description: string | null;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
}

const EMPTY = {
  id: "",
  slug: "",
  lang: "id" as Lang,
  title: "",
  excerpt: "",
  content_md: "",
  cover_url: "" as string | null,
  category: "Tips",
  author: "Tim Vowli",
  seo_title: "",
  seo_description: "",
  status: "draft" as "draft" | "published",
};
type Form = typeof EMPTY;

const LANG_NAME: Record<Lang, string> = { id: "Indonesia", ms: "Malaysia", en: "Singapore (English)" };

async function uploadImage(file: File): Promise<string> {
  const c = await compressImageToWebP(file);
  const pres = await fetch("/api/admin/artikel/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content_type: c.contentType, byte_size: c.byteSize }),
  });
  const pj = (await pres.json().catch(() => ({}))) as {
    uploadUrl?: string;
    publicUrl?: string;
    requiredHeaders?: Record<string, string>;
    error?: { message?: string };
  };
  if (!pres.ok || !pj.uploadUrl || !pj.publicUrl) throw new Error(pj.error?.message ?? "Gagal meminta izin unggah.");
  const put = await fetch(pj.uploadUrl, {
    method: "PUT",
    headers: pj.requiredHeaders ?? { "Content-Type": c.contentType },
    body: c.blob,
  });
  if (!put.ok) throw new Error("Unggah ke penyimpanan gagal (cek CORS R2).");
  return pj.publicUrl;
}

export function ArtikelPanel() {
  const [list, setList] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Form | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch("/api/admin/artikel", { cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as { articles?: Article[] };
    setList(j.articles ?? []);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  function edit(a: Article | null) {
    setMsg(null);
    setSlugTouched(!!a);
    setForm(
      a
        ? {
            id: a.id,
            slug: a.slug,
            lang: a.lang,
            title: a.title,
            excerpt: a.excerpt,
            content_md: a.content_md,
            cover_url: a.cover_url ?? "",
            category: a.category,
            author: a.author,
            seo_title: a.seo_title ?? "",
            seo_description: a.seo_description ?? "",
            status: a.status,
          }
        : { ...EMPTY },
    );
  }

  function set<K extends keyof Form>(k: K, v: Form[K]) {
    setForm((f) => {
      if (!f) return f;
      const next = { ...f, [k]: v };
      if (k === "title" && !slugTouched) next.slug = slugify(String(v));
      return next;
    });
  }

  async function save(status?: "draft" | "published") {
    if (!form) return;
    setBusy(true);
    setMsg(null);
    const payload = { ...form, status: status ?? form.status, cover_url: form.cover_url || null };
    const { id, ...body } = payload;
    const r = await fetch(id ? `/api/admin/artikel/${id}` : "/api/admin/artikel", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await r.json().catch(() => ({}))) as { article?: Article; error?: { message?: string } };
    setBusy(false);
    if (!r.ok) {
      setMsg({ ok: false, text: j.error?.message ?? "Gagal menyimpan." });
      return;
    }
    setMsg({ ok: true, text: status === "published" ? "Artikel terbit." : "Tersimpan." });
    if (j.article) edit(j.article);
    void load();
  }

  async function remove() {
    if (!form?.id) return;
    if (!window.confirm("Hapus artikel ini selamanya?")) return;
    setBusy(true);
    const r = await fetch(`/api/admin/artikel/${form.id}`, { method: "DELETE" });
    setBusy(false);
    if (!r.ok) {
      setMsg({ ok: false, text: "Gagal menghapus." });
      return;
    }
    setForm(null);
    void load();
  }

  async function pickCover(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      set("cover_url", await uploadImage(file));
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Unggah gagal." });
    }
    setBusy(false);
  }

  async function insertImage(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImage(file);
      const ta = bodyRef.current;
      const md = `\n\n![Deskripsi gambar](${url})\n\n`;
      setForm((f) => {
        if (!f) return f;
        const pos = ta ? ta.selectionStart : f.content_md.length;
        return { ...f, content_md: f.content_md.slice(0, pos) + md + f.content_md.slice(pos) };
      });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Unggah gagal." });
    }
    setBusy(false);
  }

  const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

  if (!form) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Artikel blog</h2>
          <button onClick={() => edit(null)} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">
            + Tulis artikel
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-slate-500">Memuat...</p>
        ) : list.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-sm text-slate-500">
            Belum ada artikel. Klik “Tulis artikel” untuk membuat yang pertama.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-white">
            {list.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 p-3">
                <button onClick={() => edit(a)} className="min-w-0 text-left">
                  <p className="truncate text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-slate-500">
                    {LANG_NAME[a.lang]} · /blog/{a.slug}
                  </p>
                </button>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                    a.status === "published" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {a.status === "published" ? "Terbit" : "Draf"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button onClick={() => setForm(null)} className="text-sm text-slate-600 underline">
          ← Kembali ke daftar
        </button>
        {form.id && form.status === "published" && (
          <a href={`/blog/${form.slug}`} target="_blank" rel="noreferrer" className="text-sm text-blue-700 underline">
            Lihat di web
          </a>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm md:col-span-2">
          Judul
          <input className={input} value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={160} />
        </label>
        <label className="space-y-1 text-sm">
          Alamat (slug)
          <input
            className={input}
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug", slugify(e.target.value));
            }}
          />
          <span className="text-xs text-slate-500">vowli.art/blog/{form.slug || "alamat-artikel"}</span>
        </label>
        <label className="space-y-1 text-sm">
          Bahasa / negara
          <select className={input} value={form.lang} onChange={(e) => set("lang", e.target.value as Lang)}>
            {(Object.keys(LANG_NAME) as Lang[]).map((l) => (
              <option key={l} value={l}>
                {LANG_NAME[l]}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          Kategori
          <input className={input} value={form.category} onChange={(e) => set("category", e.target.value)} maxLength={40} />
        </label>
        <label className="space-y-1 text-sm">
          Penulis
          <input className={input} value={form.author} onChange={(e) => set("author", e.target.value)} maxLength={60} />
        </label>
        <label className="space-y-1 text-sm md:col-span-2">
          Ringkasan (tampil di daftar dan hasil Google)
          <textarea className={input} rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} maxLength={400} />
        </label>
        <div className="space-y-1 text-sm md:col-span-2">
          Gambar sampul
          <div className="flex flex-wrap items-center gap-3">
            {form.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.cover_url} alt="" className="h-16 w-28 rounded object-cover" />
            ) : null}
            <input type="file" accept="image/*" disabled={busy} onChange={(e) => void pickCover(e.target.files?.[0])} />
            {form.cover_url ? (
              <button type="button" className="text-xs text-red-700 underline" onClick={() => set("cover_url", "")}>
                Hapus sampul
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="space-y-1 text-sm">
        <div className="flex items-center justify-between">
          <span>Isi artikel (Markdown)</span>
          <label className="cursor-pointer text-xs text-blue-700 underline">
            + Sisipkan gambar
            <input type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => void insertImage(e.target.files?.[0])} />
          </label>
        </div>
        <p className="text-xs text-slate-500">
          Tulis <code># Judul besar</code>, <code>## Subjudul</code>, <code>**tebal**</code>, <code>- daftar</code>,{" "}
          <code>[teks](https://tautan)</code>. Salin dari Gemini/ChatGPT/Word lalu tempel di sini: judul, daftar, dan tabel otomatis dirapikan.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <textarea
            ref={bodyRef}
            className={`${input} min-h-[360px] font-mono`}
            value={form.content_md}
            onChange={(e) => set("content_md", e.target.value)}
            onPaste={(e) => {
              const html = e.clipboardData.getData("text/html");
              if (!html || !/<(h[1-6]|ul|ol|table|strong|b)\b/i.test(html)) return;
              const md = htmlToMarkdown(html);
              if (!md) return;
              e.preventDefault();
              const ta = e.currentTarget;
              const a = ta.selectionStart;
              const b = ta.selectionEnd;
              set("content_md", ta.value.slice(0, a) + md + ta.value.slice(b));
            }}
          />
          <div className="min-h-[360px] overflow-auto rounded-lg border bg-white p-4 text-sm">
            <p className="mb-2 text-xs uppercase tracking-wide text-slate-400">Pratinjau</p>
            {renderMarkdown(form.content_md)}
          </div>
        </div>
      </div>

      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">Pengaturan Google (SEO), opsional</summary>
        <div className="mt-3 grid gap-3">
          <label className="space-y-1">
            Judul di Google (maks 70 huruf)
            <input className={input} value={form.seo_title ?? ""} onChange={(e) => set("seo_title", e.target.value)} maxLength={70} />
          </label>
          <label className="space-y-1">
            Deskripsi di Google (maks 200 huruf)
            <textarea className={input} rows={2} value={form.seo_description ?? ""} onChange={(e) => set("seo_description", e.target.value)} maxLength={200} />
          </label>
        </div>
      </details>

      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}

      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => void save("draft")} className="rounded-lg border px-4 py-2 text-sm">
          Simpan sebagai draf
        </button>
        <button disabled={busy} onClick={() => void save("published")} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white">
          {form.status === "published" ? "Simpan perubahan" : "Terbitkan"}
        </button>
        {form.id && (
          <button disabled={busy} onClick={() => void remove()} className="ml-auto rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700">
            Hapus
          </button>
        )}
      </div>
    </div>
  );
}
