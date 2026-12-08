"use client";

import { useState } from "react";
import { STUDIO_BTN_PRIMARY, STUDIO_INPUT } from "@/components/studio/StudioTopBar";
import { sanitizeSlug } from "@/lib/validators";

export interface WoLandingInitial {
  enabled: boolean;
  slug: string;
  tagline: string;
  themes: string[];
}

export interface WoThemeOption {
  id: string;
  name: string;
}

export function WoLandingSettings({
  mode,
  brandName,
  initial,
  themeOptions,
  onNotice,
}: {
  mode: "local" | "cloud";
  brandName: string;
  initial: WoLandingInitial;
  themeOptions: ReadonlyArray<WoThemeOption>;
  onNotice: (msg: string) => void;
}) {
  const [enabled, setEnabled] = useState(initial.enabled);
  const [slug, setSlug] = useState(initial.slug);
  const [tagline, setTagline] = useState(initial.tagline);
  const [themes, setThemes] = useState<string[]>(initial.themes);
  const [saving, setSaving] = useState(false);
  const [savedSlug, setSavedSlug] = useState(initial.enabled ? initial.slug : "");
  const [error, setError] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "https://vowli.art";
  const link = savedSlug ? `${origin}/w/${savedSlug}` : "";

  function toggleTheme(id: string) {
    setThemes((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (mode === "local") {
        setSavedSlug(enabled ? slug : "");
        onNotice("Halaman landing disimpan (mode lokal)");
        return;
      }
      const res = await fetch("/api/reseller/landing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, slug, tagline, themes }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Gagal menyimpan halaman landing.");
        return;
      }
      setSavedSlug(enabled ? slug : "");
      onNotice(enabled ? "Halaman landing aktif" : "Halaman landing dimatikan");
    } finally {
      setSaving(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      onNotice("Tautan halaman landing disalin");
    } catch {
      onNotice("Tidak bisa menyalin otomatis. Salin tautannya secara manual.");
    }
  }

  return (
    <section aria-labelledby="blok-landing" className="space-y-4">
      <div>
        <h2 id="blok-landing" className="text-xl font-bold tracking-tight">Halaman landing {brandName.trim() || "WO"}</h2>
        <p className="text-sm text-vowli-muted mt-1">
          Halaman sendiri untuk calon klien: menampilkan brand dan nomor Anda, bukan halaman utama Vowli. Kirim tautannya ke klien.
        </p>
      </div>

      <form onSubmit={handleSave} className="rounded-card bg-white border border-vowli-line shadow-sm p-6 space-y-5">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-5 h-5 accent-vowli-ink"
          />
          <span className="text-sm font-semibold">Aktifkan halaman landing</span>
        </label>

        <div>
          <label htmlFor="wo-landing-slug" className="block text-xs font-semibold text-vowli-muted mb-1.5">Alamat halaman</label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-vowli-muted shrink-0">{origin.replace(/^https?:\/\//, "")}/w/</span>
            <input
              id="wo-landing-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(sanitizeSlug(e.target.value))}
              placeholder="nama-wo-anda"
              maxLength={40}
              className={STUDIO_INPUT}
            />
          </div>
          <p className="text-xs text-vowli-muted mt-1.5">3 sampai 40 karakter: huruf kecil, angka, dan tanda hubung.</p>
        </div>

        <div>
          <label htmlFor="wo-landing-tagline" className="block text-xs font-semibold text-vowli-muted mb-1.5">Kalimat pembuka (opsional)</label>
          <textarea
            id="wo-landing-tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            rows={2}
            maxLength={200}
            placeholder="Undangan digital elegan untuk hari bahagia Anda, siap dalam 1 hari."
            className={`${STUDIO_INPUT} h-auto py-2.5`}
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-vowli-muted mb-1.5">
            Tema yang ditampilkan ({themes.length === 0 ? "semua tema" : `${themes.length} dipilih`})
          </span>
          <div className="max-h-56 overflow-auto rounded-control border border-vowli-line p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
            {themeOptions.map((t) => (
              <label key={t.id} className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={themes.includes(t.id)}
                  onChange={() => toggleTheme(t.id)}
                  className="w-4 h-4 accent-vowli-ink"
                />
                <span>{t.name}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-vowli-muted mt-1.5">Kosongkan semua centang untuk menampilkan semua tema.</p>
        </div>

        {error && (
          <p role="alert" className="text-sm text-vowli-err">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className={STUDIO_BTN_PRIMARY}>
            {saving ? "Menyimpan..." : "Simpan halaman landing"}
          </button>
          {link && (
            <>
              <button
                type="button"
                onClick={() => void copyLink()}
                className="h-11 px-5 rounded-pill border border-vowli-border bg-white text-sm font-semibold hover:border-vowli-ink transition-colors cursor-pointer"
              >
                Salin tautan
              </button>
              <a
                href={`/w/${savedSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-vowli-royal underline underline-offset-2"
              >
                Buka halaman
              </a>
            </>
          )}
        </div>
        {link && <p className="vowli-num text-xs text-vowli-muted break-all">{link}</p>}
      </form>
    </section>
  );
}
