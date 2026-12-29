"use client";

import { useEffect, useRef } from "react";
import type { LandingTheme } from "@/components/landing/home/landingThemes";

/** Deretan sampul di samping HP. Satu ketukan mengganti tema seluruh halaman. */
export function ThemeRail({
  themes,
  activeId,
  onPick,
}: {
  themes: ReadonlyArray<LandingTheme>;
  activeId: string;
  onPick: (id: string) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !item) return;
    // Hanya deretan ini yang bergeser, bukan halaman.
    list.scrollTo({
      left: item.offsetLeft - (list.clientWidth - item.clientWidth) / 2,
      top: item.offsetTop - (list.clientHeight - item.clientHeight) / 2,
      behavior: "smooth",
    });
  }, [activeId]);

  return (
    <div className="vh-rail" role="group" aria-label="Ganti tema undangan">
      <div ref={listRef} className="vh-rail-list">
        {themes.map((t) => (
          <button key={t.id} type="button" aria-pressed={t.id === activeId} aria-label={`Tema ${t.name}`} title={t.name} onClick={() => onPick(t.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/katalog/mini/${t.id}-240.webp`} alt="" width={240} height={427} loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}
