"use client";

import { useRef, useState } from "react";
import { Cover } from "@/components/landing/home/Fan";
import type { LandingTheme, LandingThemeGroup } from "@/components/landing/home/landingThemes";

const GROUPS: ReadonlyArray<{ id: LandingThemeGroup; title: string; tab: string; plan: string }> = [
  { id: "minimalis", title: "Minimalist", tab: "Minimalist", plan: "Paket Pro" },
  { id: "pro", title: "Lanskap dan bunga", tab: "Bunga", plan: "Paket Pro" },
  { id: "gold", title: "Adat Nusantara", tab: "Adat", plan: "Paket Gold" },
  { id: "lite", title: "Klasik", tab: "Klasik", plan: "Paket Lite" },
];

/** Banyaknya sampul yang langsung tampil di HP sebelum tombol "Lihat ... lainnya". */
const FIRST_COVERS = 6;

/**
 * Semua tema. Di layar lebar berupa daftar nama dengan sampul besar yang mengikuti tetikus;
 * di HP satu kelompok per tab, sampulnya tersusun dua kolom. Memilih satu tema membuka demonya.
 */
export function ThemeIndex({
  themes,
  bride,
  groom,
  priceOf,
  onOpen,
}: {
  themes: ReadonlyArray<LandingTheme>;
  bride: string;
  groom: string;
  priceOf: (group: LandingThemeGroup) => string;
  onOpen: (id: string) => void;
}) {
  const [hover, setHover] = useState<LandingTheme | null>(null);
  const peek = useRef<HTMLDivElement>(null);
  // Tab dan "lainnya" hanya berlaku di HP; di layar lebar semua kelompok selalu tampil.
  const [tab, setTab] = useState<LandingThemeGroup>("minimalis");
  const [all, setAll] = useState(false);
  const groups = useRef<HTMLDivElement>(null);

  function showAll() {
    setAll(true);
    const next = groups.current?.querySelector<HTMLElement>(`[data-on="true"] li:nth-child(${FIRST_COVERS + 1}) button`);
    requestAnimationFrame(() => next?.focus({ preventScroll: true }));
  }

  /** Sampul besar berdiri di samping nama yang ditunjuk, tingginya mengikuti tetikus. */
  function place(target: EventTarget, y: number) {
    const el = peek.current;
    const button = target instanceof Element ? target.closest("button") : null;
    if (!el || !button) return;
    const box = button.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = box.right + 28 + w > window.innerWidth - 16 ? box.left - 28 - w : box.right + 28;
    const top = Math.min(Math.max(84, y - h / 2), window.innerHeight - h - 16);
    el.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
  }

  return (
    <section id="tema" className="vh-section vh-index">
      <h2 className="vh-h2">
        <span>{themes.length} tema.</span> <span>Mana yang paling kalian?</span>
      </h2>
      <div role="group" aria-label="Kelompok tema" className="vh-tabs vh-index-tabs">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={tab === g.id}
            onClick={() => {
              setTab(g.id);
              setAll(false);
            }}
          >
            {g.tab}
          </button>
        ))}
      </div>
      <div
        ref={groups}
        className="vh-index-groups"
        onPointerMove={(e) => e.pointerType === "mouse" && place(e.target, e.clientY)}
        onPointerLeave={() => setHover(null)}
      >
        {GROUPS.map((g) => {
          const items = themes.filter((t) => t.group === g.id);
          const rest = items.length - FIRST_COVERS;
          return (
            <div key={g.id} className="vh-index-group" data-on={tab === g.id} data-all={all}>
              <div>
                <h3>{g.title}</h3>
                <p>
                  <span>{items.length} tema,</span> {g.plan} {priceOf(g.id)}
                </p>
              </div>
              <ul>
                {items.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      data-dim={hover !== null && hover.id !== t.id}
                      onClick={() => {
                        setHover(null);
                        onOpen(t.id);
                      }}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "mouse") return;
                        place(e.currentTarget, e.clientY);
                        setHover(t);
                      }}
                    >
                      <Cover theme={t} bride={bride} groom={groom} sizes="(min-width: 900px) 48px, (min-width: 600px) 30vw, 46vw" />
                      <span>{t.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {rest > 0 && !all && (
                <button type="button" className="vh-btn vh-btn-line vh-index-more" onClick={showAll}>
                  Lihat {rest} tema lainnya
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div ref={peek} className="vh-peek" data-on={hover !== null} aria-hidden="true">
        {hover && <Cover key={hover.id} theme={hover} bride={bride} groom={groom} sizes="280px" eager />}
      </div>
    </section>
  );
}
