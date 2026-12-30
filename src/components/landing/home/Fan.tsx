"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LandingTheme } from "@/components/landing/home/landingThemes";

/** Sudut antar-sampul (derajat) dan banyaknya sampul di tiap sisi. */
const STEP = 11.3;
const SIDE = 4;

const mod = (n: number, m: number) => ((n % m) + m) % m;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Gambar sampul dengan nama pasangan di atasnya. */
export function Cover({
  theme,
  bride,
  groom,
  sizes,
  eager = false,
  first = false,
}: {
  theme: LandingTheme;
  bride: string;
  groom: string;
  sizes: string;
  eager?: boolean;
  first?: boolean;
}) {
  // Kata terpanjang menentukan ukuran huruf, supaya nama panjang tetap muat di sampul.
  const word = Math.max(...`${bride} &_${groom}`.split(" ").map((w) => w.length));
  return (
    <span className="vh-cover" style={{ color: theme.coverInk }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/katalog/mini/${theme.id}-480.webp`}
        srcSet={`/katalog/mini/${theme.id}-240.webp 240w, /katalog/mini/${theme.id}-480.webp 480w`}
        sizes={sizes}
        alt=""
        loading={eager ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
        draggable={false}
      />
      <span className="vh-cover-names" style={{ "--top": `${theme.coverTop}%`, "--word": word } as CSSProperties}>
        <span>{bride}</span> <span>&amp;&nbsp;{groom}</span>
      </span>
    </span>
  );
}

interface FanProps {
  themes: ReadonlyArray<LandingTheme>;
  activeId: string;
  bride: string;
  groom: string;
  /** false saat kipas sudah terlipat (bagian cerita) atau demo satu layar penuh. */
  enabled: boolean;
  onPick: (id: string) => void;
  onMoving: (moving: boolean) => void;
  /** Undangan hidup, ditumpuk tepat di atas sampul tengah. */
  children: ReactNode;
}

/**
 * Kipas berisi sampul semua tema. Digeser dengan jari, tetikus, atau trackpad, lalu berhenti
 * tepat di satu sampul. Posisi memakai angka tak terbatas supaya kipas berputar tanpa ujung.
 */
export function Fan({ themes, activeId, bride, groom, enabled, onPick, onMoving, children }: FanProps) {
  const n = themes.length;
  const activeIndex = Math.max(0, themes.findIndex((t) => t.id === activeId));
  const [center, setCenter] = useState(activeIndex);
  const pos = useRef(activeIndex);
  const target = useRef(activeIndex);
  const raf = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<number, HTMLDivElement>());
  const drag = useRef<{ id: number; x: number; from: number; lastX: number; lastT: number; v: number; moved: boolean; gap: number } | null>(null);
  const swallowClick = useRef(false);
  const latest = useRef({ onPick, onMoving, enabled });
  latest.current = { onPick, onMoving, enabled };

  const paint = useCallback(() => {
    for (const [slot, el] of cards.current) {
      const d = slot - pos.current;
      el.style.setProperty("--a", (d * STEP).toFixed(3));
      el.style.zIndex = String(20 - Math.round(Math.abs(d) * 2));
    }
    const c = Math.round(pos.current);
    setCenter((old) => (old === c ? old : c));
  }, []);

  useIsoLayoutEffect(paint, [center, paint]);

  const glideTo = useCallback(
    (goal: number, announce: boolean) => {
      target.current = goal;
      cancelAnimationFrame(raf.current);
      latest.current.onMoving(true);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let last = performance.now();
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const left = goal - pos.current;
        if (calm || Math.abs(left) < 0.002) {
          pos.current = goal;
          paint();
          latest.current.onMoving(false);
          const picked = themes[mod(goal, n)];
          if (announce && picked) latest.current.onPick(picked.id);
          return;
        }
        pos.current += left * (1 - Math.exp(-dt * 8.5));
        paint();
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    },
    [n, paint, themes],
  );

  // Tema dipilih dari tempat lain (daftar tema, tombol panah): putar lewat jalan terdekat.
  useEffect(() => {
    if (mod(target.current, n) === activeIndex) return;
    let d = mod(activeIndex - Math.round(target.current), n);
    if (d > n / 2) d -= n;
    const goal = Math.round(target.current) + d;
    if (Math.abs(d) > SIDE) pos.current = goal - Math.sign(d) * 2;
    glideTo(goal, false);
  }, [activeIndex, glideTo, n]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const gap = () => (root.current?.getBoundingClientRect().width ?? 300) * 0.92;

  // Trackpad: geser dua jari ke samping.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let rest = 0;
    const onWheel = (e: WheelEvent) => {
      if (!latest.current.enabled || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      cancelAnimationFrame(raf.current);
      latest.current.onMoving(true);
      pos.current += e.deltaX / gap();
      paint();
      window.clearTimeout(rest);
      rest = window.setTimeout(() => glideTo(Math.round(pos.current), true), 110);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.clearTimeout(rest);
      el.removeEventListener("wheel", onWheel);
    };
  }, [glideTo, paint]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!enabled || e.button !== 0) return;
    swallowClick.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, from: pos.current, lastX: e.clientX, lastT: e.timeStamp, v: 0, moved: false, gap: gap() };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true;
      d.x = e.clientX;
      cancelAnimationFrame(raf.current);
      d.from = pos.current;
      e.currentTarget.setPointerCapture(e.pointerId);
      onMoving(true);
    }
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.v = d.v * 0.6 + ((e.clientX - d.lastX) / dt) * 0.4;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    pos.current = d.from - (e.clientX - d.x) / d.gap;
    paint();
  }

  function onPointerEnd(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    swallowClick.current = true;
    const still = e.timeStamp - d.lastT > 80;
    glideTo(Math.round(pos.current - (still ? 0 : (d.v * 190) / d.gap)), true);
  }

  const slots = Array.from({ length: SIDE * 2 + 1 }, (_, i) => center - SIDE + i);

  return (
    <div
      ref={root}
      className="vh-fan"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={(e) => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {slots.map((slot) => {
        const theme = themes[mod(slot, n)];
        if (!theme) return null;
        const d = slot - center;
        return (
          <div
            key={slot}
            ref={(el) => {
              if (el) cards.current.set(slot, el);
              return () => {
                cards.current.delete(slot);
              };
            }}
            className="vh-card"
            data-center={d === 0}
            style={{ "--a": (d * STEP).toFixed(3), zIndex: 20 - Math.abs(d) * 2 } as CSSProperties}
          >
            <button type="button" tabIndex={-1} aria-hidden={d === 0} aria-label={`Lihat tema ${theme.name}`} onClick={() => enabled && glideTo(slot, true)}>
              <Cover theme={theme} bride={bride} groom={groom} sizes="(min-width: 900px) 330px, 240px" eager={Math.abs(d) <= 2} first={d === 0} />
            </button>
          </div>
        );
      })}
      {children}
    </div>
  );
}
