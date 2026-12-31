"use client";

import { useState, type ReactNode } from "react";
import { Cover } from "@/components/landing/home/Cover";
import type { LandingTheme, LandingThemeGroup } from "@/components/landing/home/landingThemes";
import { TIER_LABEL } from "@/lib/tiers";

const GROUPS: ReadonlyArray<{ id: LandingThemeGroup; label: string }> = [
  { id: "pro", label: "Bunga dan alam" },
  { id: "gold", label: "Adat Nusantara" },
  { id: "minimalis", label: "Minimalis" },
  { id: "lite", label: "Klasik" },
];

/** Sampul yang tampil lebih dulu di tiap kelompok. */
const FIRST_COVERS = 8;

/** Daftar semua tema. Di layar lebar, HP di sisi kiri ikut berganti; di HP ada bilah kecil di bawah. */
export function ThemePicker({
  themes,
  theme,
  bride,
  groom,
  group,
  onGroup,
  onPick,
  children,
}: {
  themes: ReadonlyArray<LandingTheme>;
  theme: LandingTheme;
  bride: string;
  groom: string;
  group: LandingThemeGroup;
  onGroup: (group: LandingThemeGroup) => void;
  onPick: (id: string) => void;
  /** HP pratinjau untuk layar lebar. */
  children: ReactNode;
}) {
  const [allOf, setAllOf] = useState<LandingThemeGroup | null>(null);
  const inGroup = themes.filter((t) => t.group === group);
  const rest = allOf === group ? 0 : Math.max(0, inGroup.length - FIRST_COVERS);
  const shown = rest > 0 ? inGroup.slice(0, FIRST_COVERS) : inGroup;

  return (
    <section id="tema" className="vk-section vk-themes-section">
      <h2 className="vk-h2">Ketuk satu tema untuk mencobanya</h2>
      <p className="vk-lead">Ada {themes.length} tema. Nama kalian sudah terpasang di semuanya.</p>
      <div className="vk-themes">
        <div className="vk-side">{children}</div>
        <div>
          <div role="group" aria-label="Kelompok tema" className="vk-tabs">
            {GROUPS.map((g) => (
              <button key={g.id} type="button" aria-pressed={g.id === group} onClick={() => onGroup(g.id)}>
                {g.label}
              </button>
            ))}
          </div>
          <ul className="vk-grid">
            {shown.map((t) => (
              <li key={t.id}>
                <button type="button" className="vk-card" aria-pressed={t.id === theme.id} onClick={() => onPick(t.id)}>
                  <Cover theme={t} bride={bride} groom={groom} sizes="(min-width: 960px) 220px, 46vw" />
                  <strong>{t.name}</strong>
                  <small>{t.id === theme.id ? "Sedang dicoba" : `Paket ${TIER_LABEL[t.tier]}`}</small>
                </button>
              </li>
            ))}
          </ul>
          {rest > 0 && (
            <button type="button" className="vk-btn vk-btn-line vk-more" onClick={() => setAllOf(group)}>
              Tampilkan {rest} tema lainnya
            </button>
          )}
        </div>
      </div>

      <div className="vk-bar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/katalog/mini/${theme.id}-240.webp`} alt="" loading="lazy" />
        <div>
          <strong>{theme.name}</strong>
          <small>Paket {TIER_LABEL[theme.tier]}</small>
        </div>
        <a href="#coba">Coba buka</a>
      </div>
    </section>
  );
}
