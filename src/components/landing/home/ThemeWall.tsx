"use client";

import { useState } from "react";
import type { LandingTheme, LandingThemeGroup } from "@/components/landing/home/landingThemes";

type Filter = "semua" | LandingThemeGroup;

const GROUPS: ReadonlyArray<{ id: LandingThemeGroup; label: string; about: (n: number) => string }> = [
  { id: "pro", label: "Pro", about: (n) => `${n} tema bergaya taman, malam, dan musim` },
  { id: "gold", label: "Gold", about: (n) => `${n} tema adat Nusantara` },
  { id: "minimalis", label: "Minimalist", about: (n) => `${n} tema tenang, masuk paket Pro` },
  { id: "lite", label: "Lite", about: (n) => `${n} tema hemat` },
];

/** Dinding sampul semua tema dengan nama yang sudah diketik pengunjung. */
export function ThemeWall({
  themes,
  activeId,
  couple,
  priceOf,
  onOpen,
}: {
  themes: ReadonlyArray<LandingTheme>;
  activeId: string;
  couple: string;
  priceOf: (group: LandingThemeGroup) => string;
  onOpen: (id: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>("semua");
  const [all, setAll] = useState(false);
  const groups = GROUPS.filter((g) => filter === "semua" || g.id === filter);
  const folded = filter === "semua" && !all;

  return (
    <section id="tema" className="vh-section vh-wall-section">
      <div className="vh-wall-head">
        <div>
          <h2 className="vh-h2">{themes.length} tema, semuanya bisa dibuka di sini</h2>
          <p className="vh-lead">Ketuk satu sampul untuk membuka undangannya. Nama kalian sudah tertulis di dalamnya.</p>
        </div>
        <div role="group" aria-label="Saring tema menurut paket" className="vh-chips">
          {[{ id: "semua" as const, label: "Semua" }, ...GROUPS].map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="vh-wall" data-folded={folded}>
        {groups.map((g) => {
          const list = themes.filter((t) => t.group === g.id);
          return (
            <div key={g.id} className="vh-wall-group">
              <div className="vh-wall-title">
                <h3>{g.label}</h3>
                <p>{g.about(list.length)}</p>
                <p className="vh-wall-price">{priceOf(g.id)}</p>
              </div>
              {list.map((t) => (
                <button key={t.id} type="button" className="vh-tile" data-active={t.id === activeId} onClick={() => onOpen(t.id)}>
                  <span className="vh-tile-art" style={{ color: t.coverInk }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/katalog/mini/${t.id}-240.webp`}
                      srcSet={`/katalog/mini/${t.id}-240.webp 240w, /katalog/mini/${t.id}-480.webp 480w`}
                      sizes="(min-width: 1024px) 160px, (min-width: 640px) 22vw, 31vw"
                      alt=""
                      width={240}
                      height={427}
                      loading="lazy"
                    />
                    <span className="vh-tile-names" aria-hidden="true" style={{ top: `${t.coverTop}%` }}>
                      {couple}
                    </span>
                  </span>
                  <span className="vh-tile-name">
                    <span className="sr-only">Buka demo tema </span>
                    {t.name}
                  </span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      {filter === "semua" && !all && (
        <button type="button" className="vh-btn vh-btn-line vh-wall-more" onClick={() => setAll(true)}>
          Tampilkan semua {themes.length} tema
        </button>
      )}
    </section>
  );
}
