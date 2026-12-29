"use client";

import { useRef, useState } from "react";
import { Cover } from "@/components/landing/home/Fan";
import type { LandingTheme, LandingThemeGroup } from "@/components/landing/home/landingThemes";

const GROUPS: ReadonlyArray<{ id: LandingThemeGroup; title: string; plan: string }> = [
  { id: "minimalis", title: "Minimalist", plan: "Paket Pro" },
  { id: "pro", title: "Lanskap dan bunga", plan: "Paket Pro" },
  { id: "gold", title: "Adat Nusantara", plan: "Paket Gold" },
  { id: "lite", title: "Klasik", plan: "Paket Lite" },
];

/**
 * Semua tema. Di layar lebar berupa daftar nama dengan sampul besar yang mengikuti tetikus;
 * di HP berupa deretan sampul yang digeser ke samping. Memilih satu tema membuka demonya.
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
      <h2 className="vh-h2">{themes.length} tema. Mana yang paling kalian?</h2>
      <div
        className="vh-index-groups"
        onPointerMove={(e) => e.pointerType === "mouse" && place(e.target, e.clientY)}
        onPointerLeave={() => setHover(null)}
      >
        {GROUPS.map((g) => (
          <div key={g.id} className="vh-index-group">
            <div>
              <h3>{g.title}</h3>
              <p>
                {g.plan} {priceOf(g.id)}
              </p>
            </div>
            <ul>
              {themes
                .filter((t) => t.group === g.id)
                .map((t) => (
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
                      <Cover theme={t} bride={bride} groom={groom} sizes="(min-width: 900px) 48px, 150px" />
                      <span>{t.name}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      <div ref={peek} className="vh-peek" data-on={hover !== null} aria-hidden="true">
        {hover && <Cover key={hover.id} theme={hover} bride={bride} groom={groom} sizes="280px" eager />}
      </div>
    </section>
  );
}
