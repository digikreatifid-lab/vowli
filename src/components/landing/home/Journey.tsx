"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { DEMO_PATH, parseFromDemo, type DemoSection, type DemoState, type ToDemo } from "@/components/landing/home/demoProtocol";
import { Cover, Fan } from "@/components/landing/home/Fan";
import type { LandingTheme } from "@/components/landing/home/landingThemes";

/** Lebar layar HP yang dipakai undangan di dalam sampul tengah. */
const PHONE_WIDTH = 390;
/** Berapa tinggi layar yang digulir sampai kipas terlipat, dan untuk tiap bagian cerita. */
const FOLD = 0.7;
const HOLD = 0.85;

/** hero: kipas terbuka; fold: hijau tua mulai menyentuh kepala halaman; story: seluruh latar gelap. */
export type Scene = "hero" | "fold" | "story" | "page";

export interface StoryStep {
  section: DemoSection;
  /** Nama pendek di daftar bagian. */
  label: string;
  title: string;
  body: string;
  action?: ReactNode;
}

export interface JourneyHandle {
  /** Tampilkan demo memenuhi layar, lalu buka sampul atau lompat ke satu bagian. */
  expand: (then?: DemoSection | "open") => void;
  /** Pindahkan demo kecil ke satu bagian tanpa menggulir halaman. */
  go: (section: DemoSection) => void;
}

const DEMO_PARTS: ReadonlyArray<{ section: DemoSection; label: string }> = [
  { section: "cover", label: "Sampul" },
  { section: "mempelai", label: "Mempelai" },
  { section: "acara", label: "Acara" },
  { section: "galeri", label: "Galeri" },
  { section: "gift", label: "Kado" },
  { section: "rsvp", label: "RSVP" },
];

interface JourneyProps {
  ref?: Ref<JourneyHandle>;
  themes: ReadonlyArray<LandingTheme>;
  theme: LandingTheme;
  demo: Omit<DemoState, "sound">;
  steps: ReadonlyArray<StoryStep>;
  packageLine: string;
  startHref: string;
  onPick: (id: string) => void;
  onStep: (direction: 1 | -1) => void;
  onScene: (scene: Scene) => void;
  onExpandedChange: (expanded: boolean) => void;
  /** Judul dan kolom nama; ikut tergulir seperti biasa. */
  children: ReactNode;
}

/**
 * Bagian pembuka. Kipas sampul terlipat saat halaman digulir sampai tersisa satu undangan,
 * yang lalu menemani penjelasan tiap bagian. Undangan itu demo sungguhan di dalam iframe.
 */
export function Journey({
  ref,
  themes,
  theme,
  demo,
  steps,
  packageLine,
  startHref,
  onPick,
  onStep,
  onScene,
  onExpandedChange,
  children,
}: JourneyProps) {
  const journeyRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [shownTheme, setShownTheme] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [visible, setVisible] = useState(true);
  const [warm, setWarm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  /** -1 = kipas; 0 dan seterusnya = bagian cerita. */
  const [step, setStep] = useState(-1);
  const stepRef = useRef(-1);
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

  // Demo dimuat setelah halaman selesai, supaya judul dan sampul muncul cepat.
  useEffect(() => {
    let idle = 0;
    let warmTimer = 0;
    const start = () => {
      idle = window.setTimeout(() => setMounted(true), 900);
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
    const entry: unknown = window.history.state;
    if (typeof entry === "object" && entry !== null && "vowliDemo" in entry) window.history.back();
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
        setShownTheme(msg.themeId);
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

  // Isi bingkai selalu selebar layar HP, lalu diperkecil agar pas dengan sampul.
  useEffect(() => {
    const live = liveRef.current;
    if (!live) return;
    const fit = () => {
      const width = live.clientWidth;
      if (width > 0) live.style.setProperty("--fit", (expanded ? 1 : width / PHONE_WIDTH).toFixed(4));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(live);
    return () => ro.disconnect();
  }, [expanded]);

  // Satu pembaca gulir untuk seluruh pembuka: lipatan kipas, warna latar, dan bagian aktif.
  useEffect(() => {
    const journey = journeyRef.current;
    const pin = pinRef.current;
    if (!journey || !pin) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      if (heldRef.current) return;
      const vh = pin.clientHeight;
      const vw = pin.clientWidth;
      const box = journey.getBoundingClientRect();
      const y = -box.top / vh;
      const p = Math.min(1, Math.max(0, y / FOLD));
      journey.style.setProperty("--p", p.toFixed(4));
      // Seberapa jauh lingkaran gelap (lihat .vh-dusk) sudah menutup kepala halaman.
      const reach = p * 1.3 * Math.max(vw, vh);
      const covered = reach > Math.hypot(vw / 2, vh * 1.05) - 40;
      onScene(box.bottom < 80 ? "page" : covered ? "story" : reach > vh * 1.05 - 84 ? "fold" : "hero");
      setVisible(box.bottom > vh * 0.2);
      // Papan ketik HP yang terbuka ikut menggeser halaman; jangan pindah bagian selama menulis.
      if ((window.visualViewport?.height ?? window.innerHeight) < window.innerHeight * 0.8) return;
      const next = p < 0.72 ? -1 : Math.min(steps.length - 1, Math.max(0, Math.floor((y - FOLD) / HOLD)));
      if (next === stepRef.current) return;
      stepRef.current = next;
      setStep(next);
      post({ to: "vowli-demo", type: "go", section: steps[next]?.section ?? "cover" });
    };
    const queueRead = () => {
      raf ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", queueRead, { passive: true });
    window.addEventListener("resize", queueRead);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queueRead);
      window.removeEventListener("resize", queueRead);
    };
    // Isi `steps` berubah tiap ketikan, tetapi urutan bagiannya tetap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post, onScene, expanded, steps.length]);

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
      expand: openFull,
      go: (section) => {
        if (!heldRef.current) post({ to: "vowli-demo", type: "go", section });
      },
    }),
    [openFull, post],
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
      stepRef.current = -2;
      root.classList.remove("vh-locked");
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      // Bagian halaman lain masih inert sampai React selesai menutup demo.
      window.setTimeout(() => returnFocus.current?.focus({ preventScroll: true }), 50);
    };
  }, [expanded, collapse, onStep, onExpandedChange]);

  function scrollToStep(i: number) {
    const journey = journeyRef.current;
    const pin = pinRef.current;
    if (!journey || !pin) return;
    const top = journey.getBoundingClientRect().top + window.scrollY;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: top + (FOLD + HOLD * (i + 0.4)) * pin.clientHeight, behavior: calm ? "auto" : "smooth" });
  }

  const alive = expanded ? shownTheme !== null : shownTheme === theme.id && !moving;
  const scene = step >= 0 ? "story" : "hero";

  return (
    <div ref={journeyRef} className="vh-journey" style={{ height: `${Math.round((FOLD + HOLD * steps.length + 1) * 100)}lvh` }}>
      <div className="vh-hero" inert={expanded}>
        {children}
      </div>

      <div
        ref={pinRef}
        className="vh-pin"
        data-scene={scene}
        data-expanded={expanded}
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded || undefined}
        aria-label={expanded ? `Demo undangan tema ${theme.name}` : undefined}
      >
        <div className="vh-dusk" aria-hidden="true" />

        <Fan
          themes={themes}
          activeId={theme.id}
          bride={bride}
          groom={groom}
          enabled={scene === "hero" && !expanded}
          onPick={onPick}
          onMoving={setMoving}
        >
          <div ref={liveRef} className="vh-live" data-alive={alive}>
            {expanded && <Cover theme={theme} bride={bride} groom={groom} sizes="480px" eager />}
            {mounted && (
              <iframe
                ref={frameRef}
                src={DEMO_PATH}
                title="Undangan contoh yang bisa dibuka dan digulir"
                allow="autoplay; clipboard-write"
                tabIndex={expanded ? 0 : -1}
              />
            )}
            <button
              type="button"
              className="vh-tap"
              aria-label={`Buka undangan ${theme.name} satu layar penuh`}
              onClick={() => openFull(step > 0 ? undefined : "open")}
            />
          </div>
        </Fan>

        {/* Tetap terpasang selama demo satu layar penuh, supaya fokus bisa kembali ke tombol asalnya. */}
        <div className="vh-pill" inert={scene === "story"}>
          <button type="button" onClick={() => onStep(-1)} aria-label="Tema sebelumnya">
            <ChevronLeft aria-hidden="true" />
          </button>
          <button type="button" className="vh-pill-open" onClick={() => openFull("open")}>
            <span className="sr-only">Buka undangan </span>
            <span aria-live="polite">{theme.name}</span>
          </button>
          <button type="button" onClick={() => onStep(1)} aria-label="Tema berikutnya">
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        <div className="vh-copy">
          {steps.map((s, i) => (
            <section key={s.section} data-on={i === step} inert={i !== step}>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
              {s.action}
            </section>
          ))}
        </div>
        <nav className="vh-parts vh-parts-story" aria-label="Bagian undangan" data-on={scene === "story"} inert={scene !== "story"}>
          {steps.map((s, i) => (
            <button key={s.section} type="button" aria-current={i === step ? "true" : undefined} onClick={() => scrollToStep(i)}>
              {s.label}
            </button>
          ))}
        </nav>

        {expanded && (
          <>
            <div className="vh-bar">
              <button ref={closeRef} type="button" className="vh-icon" onClick={collapse} aria-label="Tutup demo">
                <X aria-hidden="true" />
              </button>
              <div>
                <button type="button" className="vh-icon" onClick={() => onStep(-1)} aria-label="Tema sebelumnya">
                  <ChevronLeft aria-hidden="true" />
                </button>
                <span aria-live="polite">{theme.name}</span>
                <button type="button" className="vh-icon" onClick={() => onStep(1)} aria-label="Tema berikutnya">
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
              <Link href={startHref} className="vh-btn vh-btn-pale vh-btn-small">
                Pakai tema ini
              </Link>
            </div>
            <aside className="vh-about">
              <h2>{theme.name}</h2>
              <p>{theme.description}</p>
              <p>{packageLine}</p>
              <Link href={startHref} className="vh-btn vh-btn-pale">
                Pakai tema ini
              </Link>
            </aside>
            <div role="group" aria-label="Lompat ke bagian undangan" className="vh-parts" data-on="true">
              {DEMO_PARTS.map((j) => (
                <button key={j.section} type="button" onClick={() => post({ to: "vowli-demo", type: "go", section: j.section })}>
                  {j.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
