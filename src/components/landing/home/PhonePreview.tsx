"use client";

import { Maximize2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cover } from "@/components/landing/home/Cover";
import { DEMO_PATH, parseFromDemo, type DemoState, type ToDemo } from "@/components/landing/home/demoProtocol";
import type { LandingTheme } from "@/components/landing/home/landingThemes";
import { formatIndonesianDateLong } from "@/lib/format";

/** Lebar layar HP yang dipakai undangan di dalam bingkai, lalu diperkecil supaya pas. */
const PHONE_WIDTH = 360;
/** Lama menunggu undangan termuat sebelum pengunjung diberi tahu. */
const PATIENCE_MS = 15_000;

interface PhonePreviewProps {
  theme: LandingTheme;
  bride: string;
  groom: string;
  /** YYYY-MM-DD */
  date: string;
  startHref: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  /** true: undangan disiapkan diam-diam setelah halaman selesai dimuat, supaya langsung terbuka. */
  preload?: boolean;
}

/**
 * HP berisi sampul tema. Tombol "Buka undangan" membuka undangan sungguhan (/tema/demo di dalam
 * iframe) yang bisa digulir, didengar musiknya, dan dicoba tombolnya.
 */
export function PhonePreview({ theme, bride, groom, date, startHref, open, onOpen, onClose, preload = false }: PhonePreviewProps) {
  const screenRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const leaveFullRef = useRef<HTMLButtonElement>(null);
  const resetTimer = useRef(0);
  const escapeRef = useRef(onClose);

  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [shownTheme, setShownTheme] = useState<string | null>(null);
  const [warm, setWarm] = useState(false);
  const [inView, setInView] = useState(true);
  const [live, setLive] = useState(false);
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);

  const post = useCallback((message: ToDemo) => {
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  // Disiapkan setelah halaman selesai, supaya judul dan sampul muncul lebih dulu.
  useEffect(() => {
    if (!preload) return;
    let mountTimer = 0;
    let warmTimer = 0;
    const start = () => {
      mountTimer = window.setTimeout(() => setMounted(true), 1200);
      warmTimer = window.setTimeout(() => setWarm(true), 5000);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(mountTimer);
      window.clearTimeout(warmTimer);
    };
  }, [preload]);

  useEffect(() => {
    function onMessage(ev: MessageEvent<unknown>) {
      if (ev.origin !== window.location.origin || ev.source !== frameRef.current?.contentWindow) return;
      const msg = parseFromDemo(ev.data);
      if (msg?.type === "ready") setReady(true);
      if (msg?.type === "shown") setShownTheme(msg.themeId);
      if (msg?.type === "escape") escapeRef.current();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Musik berhenti saat HP digulir keluar dari layar.
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const io = new IntersectionObserver(([e]) => setInView(Boolean(e?.isIntersecting)));
    io.observe(screen);
    return () => io.disconnect();
  }, []);

  const flushReset = useCallback(() => {
    if (!resetTimer.current) return;
    window.clearTimeout(resetTimer.current);
    resetTimer.current = 0;
    post({ to: "vowli-demo", type: "go", section: "cover" });
  }, [post]);

  const sound = warm && inView;
  const state = useMemo<DemoState>(
    () => ({ themeId: theme.id, bride, groom, date, guest: "Tante Rina", sound }),
    [theme.id, bride, groom, date, sound],
  );
  useEffect(() => {
    if (!ready) return;
    if (open) {
      flushReset();
      post({ to: "vowli-demo", type: "state", state });
      return;
    }
    // Sampul masih tertutup: tunggu pilihan pengunjung tenang dulu, supaya tidak memuat semua tema yang diketuk.
    const t = window.setTimeout(() => post({ to: "vowli-demo", type: "state", state }), 450);
    return () => window.clearTimeout(t);
  }, [ready, open, state, post, flushReset]);

  const settled = ready && shownTheme === theme.id;
  useEffect(() => {
    if (!open || !settled) return;
    // Jeda singkat supaya nama, tanggal, dan musik terbaru sudah terpasang sebelum sampul dibuka.
    const t = window.setTimeout(() => {
      post({ to: "vowli-demo", type: "open" });
      setLive(true);
    }, 80);
    return () => window.clearTimeout(t);
  }, [open, settled, post]);

  useEffect(() => {
    if (!open) return;
    setMounted(true);
    setWarm(true);
    setFailed(false);
    return () => {
      setLive(false);
      setFull(false);
      // Undangan ditutup setelah sampul kembali menutupinya.
      resetTimer.current = window.setTimeout(flushReset, 350);
    };
  }, [open, flushReset]);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  useEffect(() => {
    if (!open || live) return;
    const t = window.setTimeout(() => {
      setFailed(true);
      onClose();
    }, PATIENCE_MS);
    return () => window.clearTimeout(t);
  }, [open, live, onClose]);

  // Isi bingkai selalu selebar layar HP, lalu diperkecil agar pas.
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const fit = () => screen.style.setProperty("--fit", (screen.clientWidth / PHONE_WIDTH).toFixed(4));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(screen);
    return () => ro.disconnect();
  }, []);

  // Fokus ikut berpindah antara tombol buka dan tutup.
  const wasLive = useRef(false);
  useEffect(() => {
    if (live) (full ? leaveFullRef : closeRef).current?.focus({ preventScroll: true });
    else if (wasLive.current && (document.activeElement === document.body || document.activeElement === frameRef.current)) {
      openRef.current?.focus({ preventScroll: true });
    }
    wasLive.current = live;
  }, [live, full]);

  // Layar penuh di HP: tombol kembali menutup undangan, bukan meninggalkan halaman.
  const leaveFull = useCallback(() => {
    const entry: unknown = window.history.state;
    if (typeof entry === "object" && entry !== null && "vowliDemo" in entry) window.history.back();
    else setFull(false);
  }, []);
  // Escape: dari layar penuh kembali ke bingkai HP dulu, lalu ke sampul.
  escapeRef.current = full ? leaveFull : onClose;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") escapeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    root.classList.add("vk-locked");
    const onPop = () => setFull(false);
    window.addEventListener("popstate", onPop);
    return () => {
      root.classList.remove("vk-locked");
      window.removeEventListener("popstate", onPop);
    };
  }, [full]);

  return (
    <div className="vk-phone" data-full={full}>
      <div ref={screenRef} className="vk-screen" role={full ? "dialog" : undefined} aria-modal={full || undefined} aria-label={full ? `Undangan tema ${theme.name}` : undefined}>
        {full && (
          <div className="vk-fullbar">
            <button ref={leaveFullRef} type="button" className="vk-round" onClick={leaveFull} aria-label="Keluar dari layar penuh">
              <X aria-hidden="true" />
            </button>
            <span>{theme.name}</span>
            <Link href={startHref} className="vk-btn vk-btn-main">
              Pakai tema ini
            </Link>
          </div>
        )}
        {mounted && (
          <iframe
            ref={frameRef}
            src={DEMO_PATH}
            title={`Contoh undangan ${bride} dan ${groom}`}
            allow="autoplay; clipboard-write"
            inert={!live}
          />
        )}
        <div className="vk-face" data-away={live} inert={live}>
          <Cover theme={theme} bride={bride} groom={groom} date={formatIndonesianDateLong(date)} sizes="300px" eager={preload} />
          <button ref={openRef} type="button" className="vk-open" aria-busy={open} onPointerEnter={() => setMounted(true)} onClick={onOpen}>
            {open ? "Membuka…" : "Buka undangan"}
          </button>
        </div>
      </div>
      {live && !full && (
        <div className="vk-phone-tools">
          <button ref={closeRef} type="button" className="vk-round" onClick={onClose} aria-label="Tutup undangan" title="Tutup undangan">
            <X aria-hidden="true" />
          </button>
          <button
            type="button"
            className="vk-round vk-round-full"
            onClick={() => {
              window.history.pushState({ vowliDemo: true }, "");
              setFull(true);
            }}
            aria-label="Lihat satu layar penuh"
            title="Lihat satu layar penuh"
          >
            <Maximize2 aria-hidden="true" />
          </button>
        </div>
      )}
      <p className="vk-phone-note" role="status">
        {failed && "Undangan belum bisa dimuat. Periksa koneksi, lalu coba lagi."}
      </p>
    </div>
  );
}
