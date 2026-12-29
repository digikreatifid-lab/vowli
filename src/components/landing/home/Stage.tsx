"use client";

import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { AirCanvas } from "@/components/landing/home/AirCanvas";
import {
  DEMO_PATH,
  parseFromDemo,
  type DemoSection,
  type DemoState,
  type ToDemo,
} from "@/components/landing/home/demoProtocol";
import type { LandingTheme } from "@/components/landing/home/landingThemes";

const PHONE_WIDTH = 390;

export interface StageHandle {
  go: (section: DemoSection) => void;
  /** Tampilkan demo memenuhi layar, lalu buka sampul atau lompat ke satu bagian. */
  expand: (then?: DemoSection | "open") => void;
}

const JUMPS: ReadonlyArray<{ section: DemoSection; label: string }> = [
  { section: "cover", label: "Sampul" },
  { section: "mempelai", label: "Mempelai" },
  { section: "acara", label: "Acara" },
  { section: "galeri", label: "Galeri" },
  { section: "gift", label: "Kado" },
  { section: "rsvp", label: "RSVP" },
];

interface StageProps {
  ref?: Ref<StageHandle>;
  theme: LandingTheme;
  demo: Omit<DemoState, "sound">;
  packageLine: string;
  startHref: string;
  onStep: (direction: 1 | -1) => void;
  onExpandedChange: (expanded: boolean) => void;
}

/** Gambar panggung. Tema baru membuka dari tengah seperti gerbang sampul undangan. */
function StageArt({ theme }: { theme: LandingTheme }) {
  const [layers, setLayers] = useState([{ key: theme.id, src: theme.art }]);
  const wanted = useRef(theme.id);

  useEffect(() => {
    if (wanted.current === theme.id) return;
    wanted.current = theme.id;
    const img = new Image();
    const add = () => {
      if (wanted.current !== theme.id) return;
      setLayers((prev) => [...prev.filter((l) => l.key !== theme.id).slice(-1), { key: theme.id, src: theme.art }]);
    };
    img.onload = add;
    img.onerror = add;
    img.src = theme.art;
  }, [theme.id, theme.art]);

  return (
    <div className="vh-art" aria-hidden="true">
      {layers.map((l) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={l.key}
          src={l.src}
          alt=""
          fetchPriority="high"
          onAnimationEnd={() => setLayers((prev) => (prev.length > 1 && prev.at(-1)?.key === l.key ? prev.slice(-1) : prev))}
        />
      ))}
    </div>
  );
}

export function Stage({ ref, theme, demo, packageLine, startHref, onStep, onExpandedChange }: StageProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [visible, setVisible] = useState(true);
  const [warm, setWarm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  /** Selama satu layar penuh, pengunjung yang memegang kendali; gulir halaman diabaikan. */
  const heldRef = useRef(false);
  const queue = useRef<ToDemo[]>([]);
  const readyRef = useRef(false);

  const post = useCallback((message: ToDemo) => {
    const target = frameRef.current?.contentWindow;
    if (!readyRef.current || !target) {
      if (message.type !== "state") queue.current = [message];
      return;
    }
    target.postMessage(message, window.location.origin);
  }, []);

  const state: DemoState = { ...demo, sound: warm && (visible || expanded) };
  const stateRef = useRef(state);
  stateRef.current = state;

  // Demo dimuat setelah halaman selesai, supaya judul dan gambar pertama muncul cepat.
  useEffect(() => {
    let idle = 0;
    let warmTimer = 0;
    const start = () => {
      idle = window.setTimeout(() => setMounted(true), 250);
      warmTimer = window.setTimeout(() => setWarm(true), 5000);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(idle);
      window.clearTimeout(warmTimer);
    };
  }, []);

  const collapse = useCallback(() => {
    if (window.history.state && (window.history.state as { vowliDemo?: boolean }).vowliDemo) window.history.back();
    else setExpanded(false);
  }, []);

  useEffect(() => {
    function onMessage(ev: MessageEvent<unknown>) {
      if (ev.origin !== window.location.origin || ev.source !== frameRef.current?.contentWindow) return;
      const msg = parseFromDemo(ev.data);
      if (!msg) return;
      if (msg.type === "ready") {
        readyRef.current = true;
        setReady(true);
        post({ to: "vowli-demo", type: "state", state: stateRef.current });
      } else if (msg.type === "shown") {
        setShown(true);
        for (const m of queue.current.splice(0)) post(m);
      } else if (msg.type === "escape") {
        collapse();
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [collapse, post]);

  const { themeId, bride, groom, date, guest, photoUrl } = demo;
  const { sound } = state;
  useEffect(() => {
    if (!ready) return;
    post({ to: "vowli-demo", type: "state", state: { themeId, bride, groom, date, guest, photoUrl, sound } });
  }, [ready, post, themeId, bride, groom, date, guest, photoUrl, sound]);

  // Isi bingkai selalu selebar layar HP, lalu diperkecil agar pas.
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const fit = () => {
      const width = screen.clientWidth;
      if (width === 0) return;
      const scale = expanded && width >= 320 && window.innerWidth < 768 ? 1 : width / PHONE_WIDTH;
      screen.style.setProperty("--fit", scale.toFixed(4));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(screen);
    return () => ro.disconnect();
  }, [expanded]);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    const io = new IntersectionObserver(([e]) => setVisible(Boolean(e?.isIntersecting)), { threshold: 0.05 });
    io.observe(slot);
    return () => io.disconnect();
  }, []);

  const openFull = useCallback(
    (then?: DemoSection | "open") => {
      setMounted(true);
      setWarm(true);
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // Tombol kembali di HP menutup demo, bukan meninggalkan halaman.
      if (!heldRef.current) window.history.pushState({ vowliDemo: true }, "");
      heldRef.current = true;
      setExpanded(true);
      if (then === "open") post({ to: "vowli-demo", type: "open" });
      else if (then) post({ to: "vowli-demo", type: "go", section: then });
    },
    [post],
  );

  useImperativeHandle(
    ref,
    () => ({
      go: (section) => {
        if (!heldRef.current) post({ to: "vowli-demo", type: "go", section });
      },
      expand: openFull,
    }),
    [post, openFull],
  );

  useEffect(() => {
    onExpandedChange(expanded);
    if (!expanded) return;
    const root = document.documentElement;
    root.classList.add("vh-locked");
    closeRef.current?.focus({ preventScroll: true });
    const onPop = () => setExpanded(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") collapse();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      heldRef.current = false;
      root.classList.remove("vh-locked");
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      // Bagian halaman lain masih inert sampai React selesai menutup demo.
      window.setTimeout(() => returnFocus.current?.focus({ preventScroll: true }), 50);
    };
  }, [expanded, collapse, onStep, onExpandedChange]);

  function tilt(e: React.PointerEvent<HTMLDivElement>) {
    const phone = phoneRef.current;
    if (!phone || e.pointerType !== "mouse") return;
    const inPhone = e.target instanceof Node && phone.contains(e.target);
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    phone.style.setProperty("--ry", inPhone ? "0deg" : `${(x * 13).toFixed(2)}deg`);
    phone.style.setProperty("--rx", inPhone ? "0deg" : `${(-y * 8).toFixed(2)}deg`);
  }

  function level() {
    phoneRef.current?.style.setProperty("--ry", "0deg");
    phoneRef.current?.style.setProperty("--rx", "0deg");
  }

  return (
    <div ref={slotRef} className="vh-slot" data-expanded={expanded}>
      <div
        className="vh-stage"
        data-expanded={expanded}
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded || undefined}
        aria-label={expanded ? `Demo undangan tema ${theme.name}` : undefined}
        onPointerMove={tilt}
        onPointerLeave={level}
      >
        <StageArt theme={theme} />
        <AirCanvas air={theme.air} running={visible || expanded} />

        {expanded && (
          <div className="vh-bar">
            <button ref={closeRef} type="button" className="vh-icon" onClick={collapse} aria-label="Tutup demo">
              <X aria-hidden="true" />
            </button>
            <div className="vh-bar-theme">
              <button type="button" className="vh-icon" onClick={() => onStep(-1)} aria-label="Tema sebelumnya">
                <ChevronLeft aria-hidden="true" />
              </button>
              <span aria-live="polite">{theme.name}</span>
              <button type="button" className="vh-icon" onClick={() => onStep(1)} aria-label="Tema berikutnya">
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
            <Link href={startHref} className="vh-btn vh-btn-pop vh-bar-cta">
              Pakai tema ini
            </Link>
          </div>
        )}

        <div ref={phoneRef} className="vh-phone" onPointerEnter={level}>
          <div ref={screenRef} className="vh-screen">
            {!shown && (
              <div className="vh-poster" style={{ color: theme.coverInk }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/katalog/mini/${theme.id}-480.webp`} alt="" fetchPriority="high" />
                <p style={{ top: `${theme.coverTop}%` }}>
                  {bride} &amp; {groom}
                </p>
              </div>
            )}
            {mounted && (
              <iframe
                ref={frameRef}
                src={DEMO_PATH}
                title="Undangan contoh yang bisa dibuka dan digulir"
                allow="autoplay; clipboard-write"
                data-shown={shown}
              />
            )}
          </div>
          {!expanded && (
            <button
              type="button"
              className="vh-tap"
              aria-label="Buka undangan satu layar penuh"
              onClick={() => openFull("open")}
            />
          )}
        </div>

        {expanded ? (
          <aside className="vh-card">
            <h2>{theme.name}</h2>
            <p>{theme.description}</p>
            <p className="vh-card-price">{packageLine}</p>
            <Link href={startHref} className="vh-btn vh-btn-main">
              Pakai tema ini
            </Link>
            <div role="group" aria-label="Lompat ke bagian undangan" className="vh-jumps">
              {JUMPS.map((j) => (
                <button key={j.section} type="button" onClick={() => post({ to: "vowli-demo", type: "go", section: j.section })}>
                  {j.label}
                </button>
              ))}
            </div>
          </aside>
        ) : (
          <div className="vh-plate">
            <button type="button" className="vh-icon" onClick={() => onStep(-1)} aria-label="Tema sebelumnya">
              <ChevronLeft aria-hidden="true" />
            </button>
            <span className="vh-plate-name" aria-live="polite">
              {theme.name}
            </span>
            <button type="button" className="vh-plate-open" onClick={() => openFull("open")}>
              Buka undangan
            </button>
            <button type="button" className="vh-icon" onClick={() => onStep(1)} aria-label="Tema berikutnya">
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        )}
        {!expanded && (
          <button type="button" className="vh-icon vh-full" onClick={() => openFull()} aria-label="Lihat demo satu layar penuh">
            <Expand aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
