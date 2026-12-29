"use client";

import { DIETARY_CHOICES, buildDietaryValue, dietaryEnabled } from "@/lib/rsvp/dietary";
import { TIMEZONE_OFFSETS } from "@/lib/constants";
import { useGuest } from "@/lib/i18n/GuestLangProvider";
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildGoogleCalendarUrl,
  formatCoupleNickTitle,
  formatIndonesianDateLong,
  resolveInstagram,
} from "@/lib/format";
import { extractYoutubeId, hasGiftContent } from "@/lib/validators";
import { getTurutMengundangView } from "@/lib/turutMengundang";
import type { ThemeRendererProps, ThemeRsvpAttendanceCompat } from "@/themes/shared/internal-types";
import { useBgmPlayer } from "@/themes/shared/useBgmPlayer";
import { CountdownTiles } from "@/themes/shared/CountdownTiles";
import type { KitArtWindow, KitClosingFrame, KitFloraLayer, ThemeKit, ThemeKitPalette } from "@/themes/kit/types";
import { GalleryGrid } from "../shared/GalleryGrid";
import { VoiceNoteRecorder, voiceToPayload, type RecordedVoice } from "../shared/VoiceNoteRecorder";
import { voiceEnabled } from "@/lib/rsvp/voice";

/**
 * KitThemeStage — satu struktur untuk semua tema "tinggal isi aset".
 *
 * Urutan seksi: Sampul → Hero → Kutipan → Mempelai → Save the Date + Acara →
 * Live Streaming → Love Story → Galeri → Wedding Gift → RSVP → Penutup.
 * Panel kiri di layar desktop dirender halaman publik dari aset `desktop` (lihat kitDesktopPanel).
 * Warna hanya dari `kit.palette` (variabel --vk-*), gambar hanya dari `kit.assets`.
 */

const FALLBACK_COUPLE = "/images/demo/hero-couple.webp";
/** Rasio kanvas gambar cover bergaya "open" (768×1376). */
const OPEN_STAGE_ASPECT = 768 / 1376;

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

function paletteToVars(p: ThemeKitPalette, backgroundAsset: string | null): CSSProperties {
  const vars: Record<string, string> = {
    "--vk-heading": p.heading,
    "--vk-text": p.text,
    "--vk-muted": p.muted,
    "--vk-accent": p.accent,
    "--vk-primary": p.primary,
    "--vk-primary-light": p.primaryLight,
    "--vk-primary-hover": p.primaryHover,
    "--vk-bg-primary": p.bgPrimary,
    "--vk-bg-secondary": p.bgSecondary,
    "--vk-surface": p.surface,
    "--vk-band-from": p.bandFrom,
    "--vk-band-to": p.bandTo,
    "--vk-on-band": p.onBand,
    "--vk-border": p.borderDefault,
    "--vk-border-secondary": p.borderSecondary,
    "--vk-border-accent": p.borderAccent,
    "--vk-overlay-from": p.overlayFrom,
    "--vk-overlay-to": p.overlayTo,
    "--vk-btn-default-bg": p.buttonDefault.bg,
    "--vk-btn-default-hover": p.buttonDefault.hover,
    "--vk-btn-default-text": p.buttonDefault.text,
    "--vk-btn-default-text-hover": p.buttonDefault.textHover,
    "--vk-btn-secondary-bg": p.buttonSecondary.bg,
    "--vk-btn-secondary-hover": p.buttonSecondary.hover,
    "--vk-btn-secondary-text": p.buttonSecondary.text,
    "--vk-btn-secondary-text-hover": p.buttonSecondary.textHover,
    "--vk-btn-grad-from": p.buttonGradient.from,
    "--vk-btn-grad-to": p.buttonGradient.to,
    "--vk-btn-grad-hover-from": p.buttonGradient.hoverFrom,
    "--vk-btn-grad-hover-to": p.buttonGradient.hoverTo,
    "--vk-btn-grad-text": p.buttonGradient.text,
    "--vk-btn-grad-text-hover": p.buttonGradient.textHover,
    // Variabel kontrak --theme-* (dipakai komponen bersama).
    "--theme-bg": p.bgPrimary,
    "--theme-surface": p.surface,
    "--theme-ink": p.text,
    "--theme-muted": p.muted,
    "--theme-accent": p.primary,
    "--theme-border": p.borderDefault,
    "--theme-btn-bg": p.buttonDefault.bg,
    "--theme-btn-fg": p.buttonDefault.text,
  };
  if (backgroundAsset) vars["--vk-bg-image"] = `url("${backgroundAsset}")`;
  return vars as CSSProperties;
}

const BAND_STYLE: CSSProperties = {
  backgroundImage: "linear-gradient(180deg, var(--vk-band-from) 0%, var(--vk-band-to) 100%)",
  color: "var(--vk-on-band)",
};

function MediaSlot({
  src,
  fallbackSrc,
  label,
  className,
  priority = false,
}: {
  src: string | null;
  fallbackSrc?: string;
  label: string;
  className: string;
  priority?: boolean;
}) {
  const effectiveSrc = src || fallbackSrc || null;
  if (effectiveSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={effectiveSrc}
        alt={label}
        className={`${className} object-cover`}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
      />
    );
  }
  return (
    <div
      className={`${className} border border-dashed flex flex-col items-center justify-center text-center p-3 select-none`}
      style={{ borderColor: "var(--vk-border)", color: "var(--vk-muted)" }}
    >
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">Slot Foto</span>
      <span className="text-[11px] mt-0.5">{label}</span>
    </div>
  );
}

function Reveal({
  instant,
  className = "",
  children,
}: {
  instant: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(instant);

  useEffect(() => {
    if (instant) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -24px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [instant]);

  return (
    <div
      ref={ref}
      className={`vowli-couture-reveal-spring ${visible ? "vowli-couture-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

function Ornament({ src, compact = false }: { src: string | null; compact?: boolean }) {
  if (!src) return null;
  return (
    <div
      aria-hidden="true"
      className={`${compact ? "max-w-[220px] h-32" : "max-w-[280px] h-36"} mx-auto select-none pointer-events-none vowli-seraphine-sway`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="w-full h-full object-contain" loading="lazy" decoding="async" />
    </div>
  );
}

function Divider() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-2">
      <span className="h-px w-12" style={{ backgroundColor: "var(--vk-accent)", opacity: 0.6 }} />
      <span className="w-2 h-2 rotate-45 border" style={{ borderColor: "var(--vk-accent)" }} />
      <span className="h-px w-12" style={{ backgroundColor: "var(--vk-accent)", opacity: 0.6 }} />
    </div>
  );
}

function FramedPhoto({
  frame,
  src,
  fallbackSrc,
  label,
  sizeClass,
  priority,
}: {
  frame: ThemeKit["frame"];
  src: string | null;
  fallbackSrc?: string;
  label: string;
  sizeClass: string;
  priority?: boolean;
}) {
  const outer = frame === "oval" ? "rounded-full" : "rounded-t-[999px] rounded-b-3xl";
  const inner = frame === "oval" ? "rounded-full" : "rounded-t-[999px] rounded-b-2xl";
  return (
    <div
      className={`${sizeClass} mx-auto p-1.5 shadow-lg ${outer}`}
      style={{ backgroundColor: "var(--vk-surface)", border: "4px double var(--vk-border)" }}
    >
      <MediaSlot
        src={src}
        fallbackSrc={fallbackSrc}
        label={label}
        priority={priority}
        className={`w-full h-full ${inner}`}
      />
    </div>
  );
}

/**
 * Gambar bingkai hias (mis. cermin oval) dengan foto di dalam lubangnya.
 * `zoom` memperbesar gambar agar lubang lebih lebar; tepi kiri-kanan/atas-bawah terpotong
 * sesuai `boxAspect` (lebar/tinggi kotak tampil).
 */
function ArtFramedPhoto({
  art,
  win,
  src,
  fallbackSrc,
  label,
  priority,
  zoom,
  boxAspect = 0.66,
  className = "",
}: {
  art: string;
  win: KitArtWindow;
  src: string | null;
  fallbackSrc?: string;
  label: string;
  priority?: boolean;
  zoom?: number;
  boxAspect?: number;
  className?: string;
}) {
  const z = zoom ?? win.zoom ?? 1.25;
  const focusY = win.focusY ?? 0.5;
  // Satuan: lebar kotak = 1. Gambar diperbesar `zoom` dan diletakkan di tengah.
  const imgW = z;
  const imgH = z / win.aspect;
  const boxH = 1 / boxAspect;
  const offX = (1 - imgW) / 2;
  // Titik `focusY` gambar diletakkan di tengah kotak, tanpa memperlihatkan tepi kosong.
  const offY = Math.min(0, Math.max(boxH - imgH, boxH / 2 - imgH * focusY));
  const pct = (n: number) => `${(Math.round(n * 10000) / 100).toFixed(2)}%`;
  const inset = 0.012; // sedikit masuk agar foto tidak menutup garis emas
  const left = offX + imgW * (win.left / 100 + inset);
  const top = offY + imgH * (win.top / 100 + inset * win.aspect);
  const width = imgW * (win.width / 100 - inset * 2);
  const height = imgH * (win.height / 100 - inset * 2 * win.aspect);
  return (
    <div
      className={`relative mx-auto overflow-hidden ${className}`}
      style={{
        aspectRatio: String(boxAspect),
        // Tepi gambar memudar ke latar, jadi tidak tampak seperti kotak terpotong.
        maskImage: "radial-gradient(ellipse 64% 60% at 50% 50%, #000 66%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 64% 60% at 50% 50%, #000 66%, transparent 100%)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={art}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute max-w-none select-none"
        style={{ left: pct(offX), top: pct(offY / boxH), width: pct(imgW), height: pct(imgH / boxH) }}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
      <div
        className="absolute rounded-full overflow-hidden"
        style={{ left: pct(left), top: pct(top / boxH), width: pct(width), height: pct(height / boxH) }}
      >
        <MediaSlot src={src} fallbackSrc={fallbackSrc} label={label} priority={priority} className="w-full h-full" />
      </div>
    </div>
  );
}

/** Kotak & gaya potong foto di lubang bingkai: mengikuti topeng bentuk bila ada, jika tidak oval/radius biasa. */
function photoHoleStyle(win: KitArtWindow, mask: string | null | undefined, inset: number): CSSProperties {
  if (mask && win.shape) {
    const m = `url(${mask})`;
    return {
      left: `${win.shape.left}%`,
      top: `${win.shape.top}%`,
      width: `${win.shape.width}%`,
      height: `${win.shape.height}%`,
      maskImage: m,
      WebkitMaskImage: m,
      maskSize: "100% 100%",
      WebkitMaskSize: "100% 100%",
      maskRepeat: "no-repeat",
      WebkitMaskRepeat: "no-repeat",
    };
  }
  return {
    left: `${win.left + inset}%`,
    top: `${win.top + inset * win.aspect}%`,
    width: `${win.width - inset * 2}%`,
    height: `${win.height - inset * 2 * win.aspect}%`,
    borderRadius: win.radius,
  };
}

/**
 * Hero layar penuh: gambar bingkai tampil utuh (tanpa dipotong/dipudarkan),
 * foto di lubang bingkai, nama & tanggal polos di bawahnya.
 */
function ArtHeroStage({
  art, win, mask, photo, tone, tilt, label, title, date, ornament, instant,
}: {
  art: string; win: KitArtWindow; mask?: string | null; photo: string | null; tone?: "light" | "dark"; tilt: boolean;
  label: string; title: string; date: string; ornament: string | null; instant: boolean;
}) {
  const inset = 1.2;
  const shadow =
    tone === "dark"
      ? "0 1px 12px rgba(3,10,30,0.85), 0 0 3px rgba(3,10,30,0.6)"
      : "0 1px 12px rgba(255,255,255,0.8), 0 0 3px rgba(255,255,255,0.6)";
  const winBottom = win.top + win.height;
  return (
    <div className="relative mx-auto w-full" style={{ aspectRatio: String(win.aspect), containerType: "inline-size" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full select-none" loading="eager" decoding="async" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[14%]"
        style={{ backgroundImage: "linear-gradient(180deg, transparent, var(--vk-bg-primary))" }}
      />
      <div
        className={`absolute z-[2] overflow-hidden ${win.radius || (mask && win.shape) ? "" : "rounded-full"} ${tilt ? "vk-tilt" : ""}`}
        style={photoHoleStyle(win, mask, inset)}
      >
        <MediaSlot src={photo} fallbackSrc={FALLBACK_COUPLE} label="Foto Utama Mempelai" priority className="w-full h-full" />
      </div>
      {!win.hideLabel && (
      <div className="absolute inset-x-0 z-[3] px-[8cqw]" style={{ top: `${Math.max(1.5, win.top - 9.5)}%`, textShadow: shadow }}>
        <Reveal instant={instant}>
          <div className="font-editorial font-small-caps tracking-[0.26em] uppercase" style={{ color: "var(--vk-heading)", fontSize: "3.1cqw" }}>
            {label}
          </div>
        </Reveal>
      </div>
      )}
      <div className="absolute inset-x-0 z-[3] px-[9cqw]" style={{ top: `${winBottom + 6.4}%` }}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            inset: "-5cqw -2cqw -4cqw",
            backgroundImage:
              "radial-gradient(ellipse 62% 58% at 50% 50%, color-mix(in srgb, var(--vk-bg-primary) 92%, transparent) 0%, color-mix(in srgb, var(--vk-bg-primary) 80%, transparent) 55%, transparent 100%)",
            filter: "blur(6px)",
          }}
        />
        <Reveal instant={instant} className="relative flex flex-col items-center text-center">
          <h1 className="font-editorial font-small-caps font-semibold tracking-[0.05em]" style={{ color: "var(--vk-heading)", fontSize: "8cqw", lineHeight: 1.15 }}>
            {title}
          </h1>
          <p className="font-semibold tracking-[0.2em] uppercase" style={{ color: "var(--vk-text)", fontSize: "3cqw", marginTop: "2.4cqw" }}>
            {date}
          </p>
          {winBottom < 68 && (
            <div style={{ marginTop: "1cqw" }}>
              <Ornament src={ornament} compact />
            </div>
          )}
        </Reveal>
      </div>
    </div>
  );
}

/** Penutup layar penuh: bingkai besar + foto di tengah, lalu teks penutup tepat di bawah bingkai. */
function ArtClosingStage({
  frame, photo, children,
}: {
  frame: KitClosingFrame; photo: string | null; children: ReactNode;
}) {
  const z = frame.zoom;
  // Satuan: lebar layar = 1. Pusat lubang foto diletakkan di tengah tanpa memperlihatkan tepi gambar.
  const imgH = z / frame.aspect;
  const offX = Math.min(0, Math.max(1 - z, 0.5 - (z * (frame.left + frame.width / 2)) / 100));
  const offY = (-imgH * frame.cropTop) / 100;
  const frameEnd = offY + (imgH * frame.frameBottom) / 100;
  const boxH = Math.min(offY + imgH, frameEnd + 0.24);
  const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
  const fade = `linear-gradient(180deg, transparent 0%, #000 5%, #000 ${pct((frameEnd - 0.04) / boxH)}, transparent 100%)`;
  const hole: CSSProperties = {
    left: pct(offX + (z * frame.left) / 100),
    top: pct((offY + (imgH * frame.top) / 100) / boxH),
    width: pct((z * frame.width) / 100),
    height: pct((imgH * frame.height) / 100 / boxH),
    ...(frame.mask
      ? {
          maskImage: `url(${frame.mask})`,
          WebkitMaskImage: `url(${frame.mask})`,
          maskSize: "100% 100%",
          WebkitMaskSize: "100% 100%",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
        }
      : { borderRadius: frame.radius ?? "50%" }),
  };
  return (
    <div>
      <div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: (1 / boxH).toFixed(4), maskImage: fade, WebkitMaskImage: fade }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={frame.src}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute max-w-none select-none"
          style={{ left: pct(offX), top: pct(offY / boxH), width: pct(z), height: pct(imgH / boxH) }}
          loading="lazy"
          decoding="async"
        />
        <div className="absolute z-[2] overflow-hidden" style={hole}>
          <MediaSlot src={photo} fallbackSrc={FALLBACK_COUPLE} label="Foto Penutup" className="w-full h-full object-[50%_30%]" />
        </div>
      </div>
      <div className="relative z-[3] px-9" style={{ marginTop: pct(frameEnd + 0.045 - boxH) }}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            inset: "-6% -4% -4%",
            backgroundImage:
              "radial-gradient(ellipse 64% 60% at 50% 50%, color-mix(in srgb, var(--vk-bg-primary) 96%, transparent) 0%, color-mix(in srgb, var(--vk-bg-primary) 86%, transparent) 58%, transparent 100%)",
            filter: "blur(6px)",
          }}
        />
        <div className="relative space-y-4 max-w-[336px] mx-auto">{children}</div>
      </div>
    </div>
  );
}

function YoutubeEmbed({ url, title, aspect }: { url: string | null; title: string; aspect: "16:9" | "9:16" }) {
  const { t, tUser, fmtDate } = useGuest();
  const videoId = extractYoutubeId(url);
  const frameClass =
    aspect === "9:16"
      ? "w-56 aspect-[9/16] mx-auto rounded-2xl overflow-hidden bg-stone-950 shadow-lg"
      : "w-full aspect-video rounded-2xl overflow-hidden bg-stone-950 shadow-lg";
  if (!videoId) {
    return (
      <div className={`${frameClass} flex flex-col items-center justify-center p-5 text-center text-stone-200`}>
        <span className="text-xs font-medium">{title}</span>
        <span className="text-[11px] text-stone-400 mt-1">Tempel tautan YouTube yang valid di Studio.</span>
      </div>
    );
  }
  return (
    <div className={frameClass}>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`}
        title={title}
        className="w-full h-full"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

/** Satu layer flora hidup: pembungkus parallax + gambar yang mengayun. */
function FloraLayer({
  layer,
  animate,
  parK,
  className = "",
  style,
}: {
  layer: KitFloraLayer;
  animate: boolean;
  parK: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      className={`vk-flora-par ${className}`}
      style={{ ...style, ["--vk-par-k" as string]: parK } as CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={layer.src}
        alt=""
        draggable={false}
        data-sway={animate ? layer.sway : undefined}
        className="vk-flora select-none"
        style={{ position: "static", width: "100%", transformOrigin: layer.origin, display: "block" }}
        loading="eager"
        decoding="async"
      />
    </div>
  );
}

function AtmCard({
  bank,
  holder,
  number,
  background,
  chip = null,
  motionActive,
  sheen = false,
  onCopy,
}: {
  bank: string;
  holder: string;
  number: string;
  background: string | null;
  chip?: string | null;
  motionActive: boolean;
  sheen?: boolean;
  onCopy: (val: string, label: string) => void;
}) {
  const { t, tUser, fmtDate } = useGuest();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!motionActive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const rx = (-ny * 10).toFixed(2);
    const ry = (nx * 10).toFixed(2);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (cardRef.current) {
        cardRef.current.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
    });
  }

  function handlePointerLeave() {
    if (cardRef.current) cardRef.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden rounded-2xl aspect-[1.6/1] p-5 shadow-lg transition-transform duration-200 ease-out flex flex-col justify-between ${sheen && motionActive ? "vk-sheen" : ""}`}
      style={{
        backgroundColor: "var(--vk-surface)",
        border: "1.5px solid var(--vk-border-secondary)",
        color: "var(--vk-heading)",
      }}
    >
      {background && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={background}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover"
          loading="lazy"
        />
      )}
      <div className="relative flex items-start justify-between gap-2">
        {chip ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={chip} alt="" aria-hidden="true" className="w-11 h-auto drop-shadow-sm" loading="lazy" />
        ) : (
          <span
            aria-hidden="true"
            className="w-10 h-7 rounded-md"
            style={{ backgroundImage: "linear-gradient(135deg, #F2DFB3, #D7BB83 52%, #A98B52)" }}
          />
        )}
        <span className="font-editorial text-lg font-bold tracking-[0.12em] uppercase">{bank}</span>
      </div>
      <div className="relative">
        <div className="text-[10px] uppercase tracking-[0.2em] opacity-75">{t("Nomor Rekening")}</div>
        <div className="font-mono-tabular text-lg font-bold tracking-[0.14em]">{number}</div>
      </div>
      <div className="relative flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.16em] opacity-75">{t("Atas Nama")}</div>
          <div className="text-xs font-semibold truncate">{holder}</div>
        </div>
        <button
          type="button"
          onClick={() => onCopy(number, t("Nomor rekening {bank} disalin", { bank }))}
          className="vk-btn-gradient px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wide shadow-sm shrink-0 cursor-pointer"
        >
          {t("Salin Rekening")}
        </button>
      </div>
    </div>
  );
}

function SectionTitle({ script, sub, onBand = false }: { script: string; sub?: string; onBand?: boolean }) {
  return (
    <div className="space-y-2">
      <Divider />
      <h2
        className="font-script text-[2.6rem] leading-none pt-1"
        style={{ color: onBand ? "var(--vk-on-band)" : "var(--vk-accent)" }}
      >
        {script}
      </h2>
      {sub && (
        <p
          className="text-[11px] tracking-[0.16em] uppercase"
          style={{ color: onBand ? "var(--vk-on-band)" : "var(--vk-muted)", opacity: onBand ? 0.85 : 1 }}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

export interface KitThemeStageProps extends ThemeRendererProps {
  kit: ThemeKit;
}

export function KitThemeStage({
  content,
  guestName,
  mode,
  rsvpEnabled,
  rsvps = [],
  footerBrand,
  forceOpenCover,
  onCoverOpen,
  onSubmitRsvp,
  kit,
}: KitThemeStageProps) {
  const { t, tUser, fmtDate } = useGuest();
  const { assets, frame } = kit;
  const [internalOpened, setInternalOpened] = useState(false);
  const [gateUnveiling, setGateUnveiling] = useState(false);
  const [bodyEntering, setBodyEntering] = useState(false);
  const [gateLifting, setGateLifting] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isLowPowerDevice, setIsLowPowerDevice] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [giftOpen, setGiftOpen] = useState(mode === "builder");
  const [autoScrolling, setAutoScrolling] = useState(false);

  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState<ThemeRsvpAttendanceCompat>("Hadir");
  const [rsvpPax, setRsvpPax] = useState(2);
  const [dietChoice, setDietChoice] = useState<string>(DIETARY_CHOICES[0]);
  const [rsvpVoice, setRsvpVoice] = useState<RecordedVoice | null>(null);
  const [dietNote, setDietNote] = useState("");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [submittingRsvp, setSubmittingRsvp] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroSceneRef = useRef<HTMLDivElement | null>(null);

  const isBuilder = mode === "builder";
  const bgmRuntimeActive = !isBuilder;
  const { ytMountRef, isPlaying: bgmPlaying, startFromUserGesture, togglePlayPause } =
    useBgmPlayer(content.bgm, bgmRuntimeActive);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const nav = window.navigator as NavigatorWithMemory;
    if (
      (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 3) ||
      (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4)
    ) {
      setIsLowPowerDevice(true);
    }
    const handler = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const motionActive = content.motion_enabled && !prefersReducedMotion;
  const instantReveal = isBuilder || !motionActive;
  const turutMengundang = getTurutMengundangView(content);
  const isCoverOpened = forceOpenCover ?? internalOpened;
  const coverMinHeightClass = isBuilder ? "min-h-[680px]" : "min-h-[max(680px,100svh)]";

  // Parallax ringan ilustrasi hero (GPU translate3d, dimatikan di HP lemah).
  useEffect(() => {
    if (!motionActive || isLowPowerDevice || !isCoverOpened || isBuilder) return;
    let rafId: number | null = null;
    function update() {
      rafId = null;
      if (!heroSceneRef.current) return;
      const y = Math.min(72, window.scrollY * 0.16);
      heroSceneRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(1.04)`;
    }
    function onScroll() {
      if (rafId === null) rafId = window.requestAnimationFrame(update);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isBuilder, isCoverOpened, isLowPowerDevice, motionActive]);

  // Gulir otomatis (tombol ↓).
  useEffect(() => {
    if (!autoScrolling || !isCoverOpened || isBuilder) return;
    let rafId = 0;
    let lastTs = performance.now();
    function step(now: number) {
      const dt = Math.min(48, now - lastTs);
      lastTs = now;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= maxScroll - 4) {
        setAutoScrolling(false);
        return;
      }
      window.scrollBy(0, (dt / 16.67) * 0.85);
      rafId = window.requestAnimationFrame(step);
    }
    const stop = () => setAutoScrolling(false);
    rafId = window.requestAnimationFrame(step);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, [autoScrolling, isBuilder, isCoverOpened]);

  const photoCount = content.gallery.photos.length;
  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIndex(null);
      else if (e.key === "ArrowRight")
        setLightboxIndex((c) => (c === null ? null : (c + 1) % Math.max(1, photoCount)));
      else if (e.key === "ArrowLeft")
        setLightboxIndex((c) => (c === null ? null : (c - 1 + photoCount) % Math.max(1, photoCount)));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photoCount, lightboxIndex]);

  const coupleTitle = useMemo(
    () => formatCoupleNickTitle(content.couple, content.couple_order),
    [content.couple, content.couple_order],
  );

  const orderedProfiles = useMemo(() => {
    const bride = {
      role: "Mempelai Wanita",
      person: content.couple.bride,
      fallbackPhoto: "/images/demo/bride-portrait.webp",
    };
    const groom = {
      role: "Mempelai Pria",
      person: content.couple.groom,
      fallbackPhoto: "/images/demo/groom-portrait.webp",
    };
    return content.couple_order === "groom_first" ? [groom, bride] : [bride, groom];
  }, [content.couple, content.couple_order]);

  function showNotice(text: string) {
    setNotice(text);
    window.setTimeout(() => setNotice(null), 2200);
  }

  function copyValue(val: string, text: string) {
    if (!val) return;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(val).catch(() => {});
    } else {
      const ta = document.createElement("textarea");
      ta.value = val;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        // abaikan
      }
      document.body.removeChild(ta);
    }
    showNotice(text);
  }

  const living = kit.living ?? null;
  const livingAnimated = !!living && motionActive && !isBuilder;

  // Parallax flora latar-depan: satu listener scroll (rAF) mengisi --vk-par (px) di root.
  useEffect(() => {
    if (!livingAnimated || isLowPowerDevice || !isCoverOpened) return;
    const root = rootRef.current;
    if (!root) return;
    let rafId: number | null = null;
    function update() {
      rafId = null;
      root?.style.setProperty("--vk-par", String(Math.round(window.scrollY)));
    }
    function onScroll() {
      if (rafId === null) rafId = window.requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [livingAnimated, isLowPowerDevice, isCoverOpened]);

  // Tilt 3D halus untuk elemen .vk-tilt (hero, kartu acara) mengikuti pointer/sentuhan.
  useEffect(() => {
    if (!livingAnimated || isLowPowerDevice) return;
    const root = rootRef.current;
    if (!root) return;
    let current: HTMLElement | null = null;
    let rafId: number | null = null;
    function reset(el: HTMLElement | null) {
      if (!el) return;
      el.style.setProperty("--vt-rx", "0deg");
      el.style.setProperty("--vt-ry", "0deg");
    }
    function onMove(e: PointerEvent) {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(".vk-tilt") ?? null;
      if (el !== current) {
        reset(current);
        current = el;
      }
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        el.style.setProperty("--vt-rx", `${(-ny * 7).toFixed(2)}deg`);
        el.style.setProperty("--vt-ry", `${(nx * 9).toFixed(2)}deg`);
      });
    }
    function onEnd() {
      reset(current);
      current = null;
    }
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onEnd);
    root.addEventListener("pointerup", onEnd);
    root.addEventListener("pointercancel", onEnd);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onEnd);
      root.removeEventListener("pointerup", onEnd);
      root.removeEventListener("pointercancel", onEnd);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [livingAnimated, isLowPowerDevice]);

  function handleOpenCover() {
    // Wajib sinkron di dalam gesture pengguna (iOS Safari & WhatsApp WebView).
    startFromUserGesture();
    onCoverOpen?.();
    if (livingAnimated) {
      // Buka sampul 3D: isi undangan langsung dirender di bawah, sampul terangkat seperti tirai.
      setGateLifting(true);
      setInternalOpened(true);
      window.scrollTo({ top: 0 });
      window.setTimeout(() => setGateLifting(false), 950);
    } else if (motionActive) {
      // Transisi buka: sampul membesar & memudar ke tirai cahaya (1 dtk),
      // lalu isi undangan muncul perlahan dari balik tirai (lihat .vk-body-enter).
      setGateUnveiling(true);
      window.setTimeout(() => {
        setBodyEntering(true);
        setInternalOpened(true);
        setGateUnveiling(false);
        window.scrollTo({ top: 0 });
        window.setTimeout(() => setBodyEntering(false), 1300);
      }, 1000);
    } else {
      setInternalOpened(true);
    }
  }

  function scrollToSection(key: string) {
    setAutoScrolling(false);
    const target = rootRef.current?.querySelector<HTMLElement>(`[data-inv-sec="${key}"]`);
    target?.scrollIntoView({ behavior: motionActive ? "smooth" : "auto", block: "start" });
  }

  function scrollToTop() {
    setAutoScrolling(false);
    if (isBuilder) rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: motionActive ? "smooth" : "auto" });
  }

  async function handleRsvpSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rsvpEnabled || !onSubmitRsvp) return;
    setSubmittingRsvp(true);
    try {
      const hadVoice = Boolean(rsvpVoice);
      const result = await onSubmitRsvp({
        guest_name: rsvpName,
        attendance: rsvpAttendance,
        pax: rsvpPax,
        message: rsvpMessage,
        ...(dietaryEnabled(content) ? { dietary: buildDietaryValue(dietChoice, dietNote) } : {}),
        ...(rsvpVoice ? { voice: await voiceToPayload(rsvpVoice) } : {}),
      });
      setRsvpName("");
      setRsvpMessage("");
      setRsvpVoice(null);
      showNotice(
        hadVoice && result && result.voice_saved === false
          ? t("Ucapan terkirim, tetapi voice note gagal tersimpan.")
          : "Ucapan & konfirmasi kehadiran terkirim",
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : t("Gagal mengirim konfirmasi RSVP."));
    } finally {
      setSubmittingRsvp(false);
    }
  }

  const activeEvents = content.events.filter((ev) => ev.enabled);
  const lightboxPhoto = lightboxIndex !== null ? (content.gallery.photos[lightboxIndex] ?? null) : null;
  const sceneImage = assets.scene ?? assets.background;
  const photoFrameArt =
    assets.photoFrame && kit.photoFrameWindow
      ? { src: assets.photoFrame, win: kit.photoFrameWindow, mask: assets.photoMask ?? null }
      : null;
  const plaque = kit.coverStyle === "plaque" && assets.cover && kit.coverPlaque ? kit.coverPlaque : null;
  const overlayGradient = "linear-gradient(180deg, var(--vk-overlay-from) 0%, var(--vk-overlay-to) 100%)";
  const cardStyle: CSSProperties = {
    backgroundColor: "var(--vk-surface)",
    border: "3px double var(--vk-border)",
    color: "var(--vk-text)",
  };

  // ---------------------------------------------------------------- SAMPUL
  // Gaya "plaque": gambar cover punya plakat kosong; teks diletakkan tepat di dalamnya.
  // Panggung gambar mengikuti rasio asli (seperti object-cover) supaya posisi plakat tetap pas.
  const plaqueGate = plaque ? (
    <section
      className={`cover-stage relative ${coverMinHeightClass} w-full overflow-hidden`}
      style={{ backgroundColor: "var(--vk-bg-secondary)", color: "var(--vk-heading)" }}
    >
      <div
        className="absolute left-1/2 top-1/2 transition-[transform,filter] duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          // Tinggi sampul = min-height-nya (isi semuanya absolute), jadi pakai rumus yang sama.
          width: `max(100%, calc(${isBuilder ? "680px" : "max(680px, 100svh)"} * ${plaque.aspect.toFixed(4)}))`,
          aspectRatio: plaque.aspect.toFixed(4),
          transform: `translate(-50%, -50%) scale(${gateUnveiling ? 1.14 : 1})`,
          filter: gateUnveiling ? "blur(3px) brightness(1.06)" : "none",
          containerType: "inline-size",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assets.cover ?? ""}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full select-none"
          fetchPriority="high"
          decoding="async"
        />
        <div
          className="absolute flex flex-col items-center justify-center text-center transition-all duration-[800ms] ease-out"
          style={{
            left: `${plaque.left}%`,
            top: `${plaque.top}%`,
            width: `${plaque.width}%`,
            height: `${plaque.height}%`,
            padding: "3cqw 4cqw",
            gap: "2.2cqw",
            opacity: gateUnveiling ? 0 : 1,
            transform: gateUnveiling ? "translateY(-3cqw) scale(1.03)" : "none",
          }}
        >
          <div data-vm="1" className="font-editorial font-small-caps tracking-[0.24em] uppercase" style={{ fontSize: "2.5cqw", color: "var(--vk-muted)" }}>
            {content.cover.label_top || kit.scriptTitle}
          </div>
          <div data-vm="3" className="font-script leading-none" style={{ fontSize: "6.4cqw", color: "var(--vk-accent)" }}>
            {t("Save the Date")}
          </div>
          <h1
            data-vm="4"
            className="font-editorial font-small-caps font-semibold leading-[1.1] tracking-[0.04em] break-words max-w-full"
            style={{ fontSize: "7cqw" }}
          >
            {coupleTitle}
          </h1>
          <Divider />
          <div data-vm="5" className="font-semibold tracking-[0.16em] uppercase" style={{ fontSize: "2.5cqw", color: "var(--vk-muted)" }}>
            {fmtDate(content.hero_date)}
          </div>
        </div>
        <div
          data-vm="6"
          className="absolute left-1/2 -translate-x-1/2 rounded-3xl text-center shadow-xl backdrop-blur-sm transition-all duration-[800ms] ease-out"
          style={{
            top: `${(plaque.top + plaque.height + 2).toFixed(2)}%`,
            width: "62%",
            padding: "3.2cqw 4.5cqw",
            backgroundColor: "var(--vk-bg-primary)",
            border: "1.5px solid var(--vk-border-secondary)",
            opacity: gateUnveiling ? 0 : 1,
            transform: gateUnveiling ? "translateY(3cqw)" : "none",
          }}
        >
          <div style={{ fontSize: "2.7cqw", color: "var(--vk-muted)" }}>{t("Kepada Yth. Bapak/Ibu/Saudara/i")}</div>
          <div className="font-editorial font-bold break-words" style={{ fontSize: "4.4cqw", margin: "1cqw 0 2.6cqw" }}>
            {guestName || t("Tamu Undangan")}
          </div>
          <button
            type="button"
            onClick={handleOpenCover}
            data-vm="7"
            className="vk-btn-gradient w-full rounded-full font-bold tracking-[0.12em] uppercase shadow-md cursor-pointer"
            style={{ fontSize: "max(11px, 2.8cqw)", padding: "2.6cqw 4cqw" }}
          >
            {tUser(content.cover.button_text)}
          </button>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="vk-gate-veil pointer-events-none absolute inset-0 z-20"
        data-active={gateUnveiling ? "true" : "false"}
      />
    </section>
  ) : null;

  // Gaya "open": gambar cover berlatar bersih (ruang kosong di tengah), flora hidup di sudut,
  // teks langsung di atas kertas tanpa kartu. Kanvas mengikuti rasio asli gambar (seperti plaque).
  const openGate =
    kit.coverStyle === "open" && assets.cover && living ? (
      <section
        className={`cover-stage relative ${coverMinHeightClass} w-full overflow-hidden`}
        style={{
          backgroundColor: "var(--vk-bg-secondary)",
          color: living.coverInk ? living.coverInk.heading : "var(--vk-heading)",
          ...(living.coverInk
            ? ({
                "--vk-heading": living.coverInk.heading,
                "--vk-muted": living.coverInk.muted,
                "--vk-accent": living.coverInk.accent,
              } as CSSProperties)
            : null),
        }}
      >
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: `max(100%, calc(${isBuilder ? "680px" : "max(680px, 100svh)"} * ${OPEN_STAGE_ASPECT.toFixed(4)}))`,
            aspectRatio: OPEN_STAGE_ASPECT.toFixed(4),
            transform: "translate(-50%, -50%)",
            containerType: "inline-size",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assets.cover}
            alt=""
            aria-hidden="true"
            data-vm="bg"
            className="pointer-events-none absolute inset-0 w-full h-full select-none"
            fetchPriority="high"
            decoding="async"
          />
          {living.flora.map((layer) => (
            <FloraLayer
              key={layer.src}
              layer={layer}
              animate={livingAnimated}
              parK={0}
              style={{
                left: `${layer.stage.left}%`,
                top: `${layer.stage.top}%`,
                width: `${layer.stage.width}%`,
              }}
            />
          ))}
          <div
            className="absolute inset-x-0 flex flex-col items-center text-center"
            style={{ top: `${living.coverTextTop ?? 33}%`, padding: "0 12cqw", gap: "1.6cqw", textShadow: kit.tone === "dark" || living.coverInk ? "0 1px 12px rgba(3,10,30,0.85), 0 0 3px rgba(3,10,30,0.6)" : "0 1px 12px rgba(255,255,255,0.75)" }}
          >
            <div data-vm="1" className="font-editorial font-small-caps tracking-[0.24em] uppercase" style={{ fontSize: "2.7cqw", color: "var(--vk-muted)" }}>
              {content.cover.label_top || kit.scriptTitle}
            </div>
            <div data-vm="3" className="font-script leading-none" style={{ fontSize: "7.4cqw", color: "var(--vk-accent)" }}>
              {t("Save the Date")}
            </div>
            <h1
              data-vm="4"
              className="font-editorial font-small-caps font-semibold leading-[1.08] tracking-[0.04em] break-words max-w-full"
              style={{ fontSize: "8.6cqw" }}
            >
              {coupleTitle}
            </h1>
            <div data-vm="5" className="font-semibold tracking-[0.16em] uppercase" style={{ fontSize: "2.7cqw", color: "var(--vk-muted)" }}>
              {fmtDate(content.hero_date)}
            </div>
            {!living.coverSplit && (
              <div data-vm="6" className="w-full flex flex-col items-center" style={{ marginTop: "3.4cqw", gap: "1cqw" }}>
                <div style={{ fontSize: "2.8cqw", color: "var(--vk-muted)" }}>{t("Kepada Yth. Bapak/Ibu/Saudara/i")}</div>
              <div className="font-editorial font-bold break-words max-w-full" style={{ fontSize: "5cqw" }}>
                {guestName || t("Tamu Undangan")}
              </div>
              <div className="italic" style={{ fontSize: "2.3cqw", color: "var(--vk-muted)" }}>
                {t("Mohon maaf bila ada kesalahan penulisan nama/gelar")}
              </div>
              <button
                type="button"
                onClick={handleOpenCover}
                data-vm="7"
                className="vk-btn-gradient rounded-full font-bold tracking-[0.14em] uppercase shadow-lg cursor-pointer"
                style={{ fontSize: "max(11px, 2.9cqw)", padding: "2.8cqw 9cqw", marginTop: "2.2cqw" }}
              >
                {tUser(content.cover.button_text)}
              </button>
              </div>
            )}
          </div>
          {living.coverSplit && (
            <div
              data-vm="6"
              className="absolute inset-x-0 flex flex-col items-center text-center"
              style={{ bottom: "6%", padding: "0 17cqw", gap: "2.4cqw" }}
            >
              <div
                className="w-full rounded-[6cqw] backdrop-blur-md"
                style={{
                  padding: "3.4cqw 4cqw",
                  backgroundColor: "color-mix(in srgb, var(--vk-surface) 88%, transparent)",
                  border: "1.5px solid var(--vk-border)",
                  boxShadow: "0 3cqw 7cqw rgba(54,46,38,0.12)",
                }}
              >
                <div style={{ fontSize: "2.8cqw", color: "var(--vk-muted)" }}>{t("Kepada Yth. Bapak/Ibu/Saudara/i")}</div>
                <div className="font-editorial font-bold break-words max-w-full" style={{ fontSize: "5.4cqw", marginTop: "0.6cqw" }}>
                  {guestName || t("Tamu Undangan")}
                </div>
                <div className="italic" style={{ fontSize: "2.1cqw", color: "var(--vk-muted)", marginTop: "1cqw" }}>
                  {t("Mohon maaf bila ada kesalahan penulisan nama/gelar")}
                </div>
              </div>
              <button
                type="button"
                onClick={handleOpenCover}
                data-vm="7"
                className="vk-btn-gradient rounded-full font-bold tracking-[0.14em] uppercase shadow-lg cursor-pointer"
                style={{ fontSize: "max(11px, 2.9cqw)", padding: "2.8cqw 9cqw" }}
              >
                {tUser(content.cover.button_text)}
              </button>
            </div>
          )}
        </div>
      </section>
    ) : null;
  const coverGate = plaqueGate ?? openGate ?? (
    <section
      className={`cover-stage relative ${coverMinHeightClass} flex flex-col items-center text-center overflow-hidden ${
        kit.coverStyle === "medallion" ? "justify-center px-5 py-8" : "justify-between px-6 py-11"
      }`}
      style={{ backgroundColor: "var(--vk-bg-secondary)", color: "var(--vk-heading)" }}
    >
      <div
        aria-hidden="true"
        data-vm="bg"
        className="pointer-events-none absolute inset-0 transition-[transform,filter] duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: gateUnveiling ? "scale(1.14)" : "scale(1.01)",
          filter: gateUnveiling ? "blur(3px) brightness(1.06)" : "none",
        }}
      >
        <MediaSlot
          src={kit.coverStyle === "fullbleed" ? (content.cover.photo_url || assets.cover) : assets.cover}
          fallbackSrc={kit.coverStyle === "fullbleed" ? FALLBACK_COUPLE : undefined}
          label="Latar Sampul"
          priority
          className="w-full h-full"
        />
      </div>
      {kit.coverStyle === "fullbleed" && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: overlayGradient }} />
      )}

      <div
        className={`relative z-10 w-full transition-all duration-[800ms] ease-out ${
          kit.coverStyle === "fullbleed" ? "flex-1 flex flex-col justify-between items-center" : "max-w-[348px]"
        }`}
        style={{
          opacity: gateUnveiling ? 0 : 1,
          transform: gateUnveiling ? "translate3d(0, -26px, 0) scale(1.05)" : "none",
        }}
      >
        {kit.coverStyle === "medallion" ? (
          <>
            <div
              className="rounded-[200px] px-6 pt-10 pb-16 shadow-[0_22px_50px_rgba(0,0,0,0.14)] backdrop-blur-xs space-y-3.5"
              style={{ backgroundColor: "var(--vk-bg-primary)", border: "4px double var(--vk-border)" }}
            >
              <div data-vm="1" className="font-editorial font-small-caps text-xs tracking-[0.26em] uppercase">
                {content.cover.label_top || kit.scriptTitle}
              </div>
              <div data-vm="2">
                <FramedPhoto
                  frame={frame}
                  src={content.cover.photo_url}
                  fallbackSrc={FALLBACK_COUPLE}
                  label="Foto Sampul"
                  sizeClass="w-40 h-52"
                  priority
                />
              </div>
              <div data-vm="3" className="font-script text-3xl leading-none" style={{ color: "var(--vk-accent)" }}>
                {t("Save the Date")}
              </div>
              <h1 data-vm="4" className="font-editorial font-small-caps text-3xl font-semibold tracking-[0.08em] leading-tight">
                {coupleTitle}
              </h1>
              <div data-vm="5" className="text-[11px] font-medium tracking-[0.18em] uppercase" style={{ color: "var(--vk-muted)" }}>
                {fmtDate(content.hero_date)}
              </div>
              <div data-vm="6" className="pt-2 border-t space-y-2.5" style={{ borderColor: "var(--vk-border-secondary)" }}>
                <div className="text-[11px]" style={{ color: "var(--vk-muted)" }}>
                  {t("Kepada Yth. Bapak/Ibu/Saudara/i")}
                </div>
                <div className="font-editorial text-lg font-bold break-words">{guestName || t("Tamu Undangan")}</div>
                {/* Tombol dibuat ramping & di tengah agar tetap di dalam lengkung bawah medali. */}
                <button
                  type="button"
                  onClick={handleOpenCover}
                  data-vm="7"
                  className="vk-btn-gradient mx-auto block w-auto min-w-[180px] max-w-[220px] py-2.5 px-7 rounded-full text-xs font-bold tracking-[0.14em] uppercase shadow-md cursor-pointer"
                >
                  {tUser(content.cover.button_text)}
                </button>
              </div>
            </div>
            <div data-vm="8" className="-mt-4">
              <Ornament src={assets.ornament} compact />
            </div>
          </>
        ) : (
          <>
            <div className="pt-4 space-y-2" style={{ color: "var(--vk-on-band)" }}>
              <div data-vm="1" className="font-script text-3xl leading-none" style={{ color: "var(--vk-accent)" }}>
                {kit.scriptTitle}
              </div>
              <h1 data-vm="4" className="font-editorial text-2xl font-semibold uppercase tracking-[0.2em]">{coupleTitle}</h1>
            </div>
            <div
              data-vm="6"
              className="w-full max-w-[315px] rounded-3xl px-6 py-5 backdrop-blur-md border space-y-3 shadow-2xl"
              style={{ backgroundColor: "var(--vk-overlay-to)", borderColor: "var(--vk-border-secondary)", color: "var(--vk-on-band)" }}
            >
              <div className="text-[11px] tracking-[0.14em] uppercase opacity-85">
                {fmtDate(content.hero_date)}
              </div>
              <div className="text-xs opacity-85">{t("Kepada Yth. Bapak/Ibu/Saudara/i")}</div>
              <div className="font-editorial text-xl font-semibold break-words">{guestName || t("Tamu Undangan")}</div>
              <button
                type="button"
                onClick={handleOpenCover}
                data-vm="7"
                className="vk-btn-gradient w-full py-3 px-6 rounded-full text-xs font-bold uppercase tracking-[0.15em] shadow-lg cursor-pointer"
              >
                {tUser(content.cover.button_text)}
              </button>
            </div>
          </>
        )}
      </div>
      <div
        aria-hidden="true"
        className="vk-gate-veil pointer-events-none absolute inset-0 z-20"
        data-active={gateUnveiling ? "true" : "false"}
      />
    </section>
  );

  // ---------------------------------------------------------------- ISI UNDANGAN
  const body = (
    <div className="relative">
      {/* HERO */}
      <section className={`relative overflow-hidden text-center ${photoFrameArt ? "" : "px-6 pt-12 pb-14"}`}>
        {sceneImage && !photoFrameArt && (
          <div
            ref={heroSceneRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 will-change-transform"
            style={{ transform: "scale(1.04)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sceneImage} alt="" className="w-full h-full object-cover" loading="eager" />
          </div>
        )}
        {!photoFrameArt && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(180deg, transparent 0%, var(--vk-bg-primary) 62%, var(--vk-bg-primary) 100%)",
            }}
          />
        )}
        {photoFrameArt && (
          <ArtHeroStage
            art={photoFrameArt.src}
            win={photoFrameArt.win}
            mask={photoFrameArt.mask}
            photo={content.cover.photo_url}
            tone={kit.tone}
            tilt={livingAnimated}
            label={content.cover.label_top || kit.scriptTitle}
            title={coupleTitle}
            date={fmtDate(content.hero_date)}
            ornament={assets.ornament}
            instant={instantReveal}
          />
        )}
        {living &&
          living.flora.map((layer) => {
            const h = layer.hero;
            if (!h) return null;
            return (
              <FloraLayer
                key={layer.src}
                layer={layer}
                animate={livingAnimated}
                parK={layer.sway === "a" ? -0.12 : -0.08}
                className="z-[1]"
                style={{
                  width: h.width,
                  top: h.top,
                  left: h.left,
                  right: h.right,
                  bottom: h.bottom,
                  clipPath: h.clipTop ? `inset(${h.clipTop}% 0 0 0)` : undefined,
                }}
              />
            );
          })}
        {!photoFrameArt && (
        <Reveal instant={instantReveal} className="relative z-10 space-y-4" >
          <Divider />
          <div className="font-editorial font-small-caps text-xs tracking-[0.26em] uppercase" style={{ color: "var(--vk-heading)" }}>
            {content.cover.label_top || kit.scriptTitle}
          </div>
          <FramedPhoto
            frame={frame}
            src={content.cover.photo_url}
            fallbackSrc={FALLBACK_COUPLE}
            label="Foto Utama Mempelai"
            sizeClass="w-48 h-64"
            priority
          />
          <h1 className="font-editorial font-small-caps text-4xl font-semibold tracking-[0.06em] pt-1" style={{ color: "var(--vk-heading)" }}>
            {coupleTitle}
          </h1>
          <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: "var(--vk-muted)" }}>
            {fmtDate(content.hero_date)}
          </p>
          <Ornament src={assets.ornament} compact />
        </Reveal>
        )}
      </section>

      {/* KUTIPAN */}
      {content.sections.quote && (
        <section className="relative z-10 px-6 py-11 text-center" style={{ backgroundColor: "var(--vk-bg-secondary)" }}>
          <Reveal instant={instantReveal} className="max-w-[348px] mx-auto">
            <div
              className={`rounded-[28px] overflow-hidden p-4 space-y-3 shadow-lg ${livingAnimated ? "vk-tilt" : ""}`}
              style={cardStyle}
            >
              {content.quote.photo_url && (
                <MediaSlot
                  src={content.quote.photo_url}
                  label="Foto Kutipan"
                  className={
                    content.quote.photo_shape === "portrait"
                      ? "block w-[70%] mx-auto aspect-[3/4] rounded-2xl"
                      : "w-full aspect-[2.5/1] rounded-2xl"
                  }
                />
              )}
              <h2 className="font-script text-[2.5rem] leading-none pt-2" style={{ color: "var(--vk-text)" }}>
                Our Journey
              </h2>
              <p className="font-editorial italic text-[15px] leading-[1.7] px-1">{content.quote.text}</p>
              <div className="text-xs font-bold tracking-[0.14em] uppercase pb-1" style={{ color: "var(--vk-accent)" }}>
                — {content.quote.ref} —
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* MEMPELAI */}
      {content.sections.brideGroom && (
        <section
          data-inv-sec="mempelai"
          className="relative z-10 px-6 py-13 text-center"
          style={{ backgroundColor: "var(--vk-bg-primary)" }}
        >
          <Reveal instant={instantReveal} className="max-w-[348px] mx-auto space-y-8">
            <div className="space-y-2">
              <SectionTitle script="The Bride & Groom" />
              <p className="text-xs leading-relaxed" style={{ color: "var(--vk-muted)" }}>
                {t("Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami:")}
              </p>
            </div>
            <div className="space-y-7">
              {orderedProfiles.map((entry, idx) => (
                <div key={entry.role} className="space-y-3.5">
                  {idx === 1 &&
                    (assets.ampersand ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={assets.ampersand}
                        alt="dan"
                        className="w-36 h-auto mx-auto -my-2 select-none"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="font-editorial italic text-6xl leading-none py-2 select-none" style={{ color: "var(--vk-accent)" }}>
                        &amp;
                      </div>
                    ))}
                  <FramedPhoto
                    frame={frame}
                    src={entry.person.photo_url}
                    fallbackSrc={entry.fallbackPhoto}
                    label={`Potret ${entry.role}`}
                    sizeClass="w-44 h-58"
                  />
                  <div className="space-y-1.5">
                    <div className="font-script text-3xl leading-none" style={{ color: "var(--vk-accent)" }}>
                      {entry.person.nick}
                    </div>
                    <h3 className="font-editorial font-small-caps text-2xl font-bold tracking-[0.05em]" style={{ color: "var(--vk-heading)" }}>
                      {entry.person.full}
                    </h3>
                    <p className="text-xs max-w-[270px] mx-auto leading-relaxed" style={{ color: "var(--vk-muted)" }}>
                      {tUser(entry.person.parents)}
                    </p>
                  </div>
                  {entry.person.ig && (() => {
                    const ig = resolveInstagram(entry.person.ig);
                    const cls = "vk-btn-secondary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-semibold tracking-wide cursor-pointer";
                    return ig ? (
                      <a href={ig.url} target="_blank" rel="noopener noreferrer" className={cls}>
                        Instagram · @{ig.handle}
                      </a>
                    ) : (
                      <button type="button" onClick={() => copyValue(entry.person.ig, `Akun ${entry.person.ig} disalin`)} className={cls}>
                        Instagram · {entry.person.ig}
                      </button>
                    );
                  })()}
                </div>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* SAVE THE DATE + ACARA */}
      {content.sections.events && (
        <section data-inv-sec="acara" className="relative z-10 px-5 py-13 text-center overflow-hidden" style={BAND_STYLE}>
          <Reveal instant={instantReveal} className="max-w-[352px] mx-auto space-y-6">
            <SectionTitle script="Save The Date" sub={fmtDate(content.hero_date)} onBand />
            <CountdownTiles
              heroDate={content.hero_date}
                  utcOffset={TIMEZONE_OFFSETS[content.timezone].utcOffset}
              tileStyle={{ backgroundColor: "var(--vk-surface)", color: "var(--vk-heading)" }}
              labelStyle={{ color: "var(--vk-muted)" }}
            />
            <div className="space-y-5 pt-2">
              {activeEvents.map((ev) => (
                <div
                  key={ev.id}
                  className={`relative overflow-hidden shadow-2xl px-6 py-11 ${
                    frame === "arch" ? "rounded-t-[160px] rounded-b-[36px]" : "rounded-[160px]"
                  } ${livingAnimated ? "vk-tilt vk-sheen" : ""}`}
                  style={{ border: "4px double var(--vk-border)", color: "var(--vk-heading)" }}
                >
                  {sceneImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sceneImage}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                      loading="lazy"
                    />
                  )}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundColor: "var(--vk-surface)", opacity: 0.9 }} />
                  <div className="relative z-10 space-y-2.5">
                    <h3 className="font-script text-[2.4rem] leading-tight" style={{ color: "var(--vk-accent)" }}>
                      {tUser(ev.title)}
                    </h3>
                    <div className="h-px w-16 mx-auto" style={{ backgroundColor: "var(--vk-border-secondary)" }} />
                    <div className="font-editorial text-lg font-bold">{fmtDate(ev.date)}</div>
                    <div className="text-xs font-semibold tracking-wider uppercase" style={{ color: "var(--vk-muted)" }}>
                      {t("Pukul")} {tUser(ev.time)} {content.timezone}
                    </div>
                    <div className="pt-1.5 space-y-1">
                      <div className="text-xs font-bold uppercase tracking-wide">{ev.venue}</div>
                      <p className="text-xs leading-relaxed max-w-[245px] mx-auto" style={{ color: "var(--vk-muted)" }}>
                        {ev.address}
                      </p>
                    </div>
                    <div className="pt-3 flex flex-col items-center gap-2">
                      {ev.maps_url && (
                        <a
                          href={ev.maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="vk-btn-default px-5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm"
                        >
                          {t("Petunjuk Google Maps")}
                        </a>
                      )}
                      <a
                        href={buildGoogleCalendarUrl({ event: ev, coupleTitle, timezone: content.timezone })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-1.5 rounded-full text-[11px] font-semibold border transition hover:opacity-80"
                        style={{ borderColor: "var(--vk-border)", color: "var(--vk-heading)" }}
                      >
                        {t("+ Simpan ke Kalender")}
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* LIVE STREAMING */}
      {content.sections.liveStreaming && content.live_streaming.enabled && (
        <section className="relative z-10 px-6 py-11 text-center" style={{ backgroundColor: "var(--vk-bg-primary)" }}>
          <Reveal instant={instantReveal} className="max-w-[348px] mx-auto space-y-4">
            <SectionTitle script="Live Streaming" />
            <p className="text-xs leading-relaxed" style={{ color: "var(--vk-muted)" }}>
              {t("Saksikan akad dan resepsi kami secara daring melalui siaran berikut:")}
            </p>
            <div className="rounded-3xl p-4 space-y-3 shadow-xl" style={cardStyle}>
              <YoutubeEmbed url={content.live_streaming.url} title={`Live Streaming ${coupleTitle}`} aspect="16:9" />
              {content.live_streaming.url && (
                <div className="flex justify-center gap-2 pt-1">
                  <a
                    href={content.live_streaming.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="vk-btn-gradient px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider"
                  >
                    {t("Buka Siaran")}
                  </a>
                  <button
                    type="button"
                    onClick={() => copyValue(content.live_streaming.url, t("Tautan live streaming disalin"))}
                    className="vk-btn-secondary px-4 py-2 rounded-full text-[11px] font-semibold cursor-pointer"
                  >
                    {t("Salin Link")}
                  </button>
                </div>
              )}
            </div>
          </Reveal>
        </section>
      )}

      {/* LOVE STORY */}
      {content.sections.loveStory && content.love_story.chapters.length > 0 && (
        <section className="relative z-10 px-6 py-12" style={{ backgroundColor: "var(--vk-bg-secondary)" }}>
          <Reveal instant={instantReveal} className="max-w-[348px] mx-auto space-y-5">
            <div className="text-center">
              <SectionTitle script="Love Story" />
            </div>
            {content.love_story.photo_url && (
              <div className="p-1.5 rounded-2xl shadow-lg" style={{ border: "1.5px solid var(--vk-border-secondary)" }}>
                <MediaSlot
                  src={content.love_story.photo_url}
                  label="Foto Perjalanan Cinta"
                  className={
                    content.love_story.photo_aspect === "portrait" ? "w-48 h-60 mx-auto rounded-xl" : "w-full h-44 rounded-xl"
                  }
                />
              </div>
            )}
            <div className="space-y-3.5">
              {content.love_story.chapters.map((chapter, idx) => (
                <div key={`${chapter.title}-${idx}`} className="rounded-2xl p-5 space-y-1.5 shadow-md" style={cardStyle}>
                  <div className="font-editorial text-sm font-bold uppercase tracking-[0.14em]" style={{ color: "var(--vk-accent)" }}>
                    {chapter.title}
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--vk-muted)" }}>
                    {chapter.body}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* GALERI */}
      {content.sections.gallery && (
        <section data-inv-sec="galeri" className="relative z-10 px-6 py-12 text-center" style={{ backgroundColor: "var(--vk-bg-primary)" }}>
          <Reveal instant={instantReveal} className="max-w-[348px] mx-auto space-y-5">
            <SectionTitle script="Our Moments" sub={t("Potret Kebahagiaan Kami")} />
            {photoCount > 0 ? (
              <GalleryGrid
                photos={content.gallery.photos}
                altPrefix={`Galeri ${coupleTitle}`}
                onOpen={setLightboxIndex}
                tileStyle={{ border: "2px solid var(--vk-border-secondary)" }}
              />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {[1, 2, 3, 4].map((slot) => (
                  <MediaSlot key={slot} src={null} label={`Galeri ${slot}`} className="h-32 rounded-2xl" />
                ))}
              </div>
            )}
            {content.gallery.youtube_url && (
              <div className="pt-2 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--vk-accent)" }}>
                  Prewedding Film
                </div>
                <YoutubeEmbed
                  url={content.gallery.youtube_url}
                  title={`Film Prewedding ${coupleTitle}`}
                  aspect={content.gallery.video_aspect}
                />
              </div>
            )}
          </Reveal>
        </section>
      )}

      {/* WEDDING GIFT */}
      {content.sections.gift && hasGiftContent(content) && (
        <section data-inv-sec="gift" className="relative z-10 px-6 py-12 text-center" style={{ backgroundColor: "var(--vk-bg-secondary)" }}>
          <Reveal instant={instantReveal} className="max-w-[348px] mx-auto space-y-4">
            {assets.giftIcon && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assets.giftIcon} alt="" aria-hidden="true" className="w-16 h-16 mx-auto -mb-1" loading="lazy" />
            )}
            <SectionTitle script="Wedding Gift" />
            <p className="text-xs leading-relaxed" style={{ color: "var(--vk-muted)" }}>
              {t("Doa restu Bapak/Ibu/Saudara/i sudah lebih dari cukup bagi kami. Bila ingin mengirim tanda kasih, silakan tekan tombol di bawah ini.")}
            </p>
            <button
              type="button"
              aria-expanded={giftOpen}
              onClick={() => setGiftOpen((v) => !v)}
              className="vk-btn-gradient inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-[0.14em] shadow-lg cursor-pointer"
            >
              <span>{giftOpen ? t("Tutup Amplop Digital") : t("Kirim Tanda Kasih")}</span>
              <span aria-hidden="true">{giftOpen ? "▴" : "▾"}</span>
            </button>
            {giftOpen && (
              <div className="space-y-3.5 pt-2 text-left">
                {content.gifts.banks.map((b, idx) => (
                  <AtmCard
                    key={`${b.bank}-${idx}`}
                    bank={b.bank}
                    holder={b.holder}
                    number={b.number}
                    background={assets.atmCard}
                    chip={assets.atmChip ?? null}
                    motionActive={motionActive}
                    sheen={!!living}
                    onCopy={copyValue}
                  />
                ))}
                {content.gifts.physical_kado.enabled && (
                  <div className="rounded-2xl p-5 space-y-2 shadow-md" style={cardStyle}>
                    <div className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: "var(--vk-heading)" }}>
                      {t("Kirim Kado Fisik")}
                    </div>
                    <div className="text-xs font-bold">{content.gifts.physical_kado.name}</div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--vk-muted)" }}>
                      {content.gifts.physical_kado.address}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        copyValue(
                          `${content.gifts.physical_kado.name} — ${content.gifts.physical_kado.address}`,
                          t("Alamat pengiriman kado disalin"),
                        )
                      }
                      className="vk-btn-gradient mt-1 px-4 py-1.5 rounded-full text-[11px] font-bold cursor-pointer"
                    >
                      {t("Salin Alamat")}
                    </button>
                  </div>
                )}
                {content.gifts.personal_qris.enabled && (
                  <div className="rounded-2xl p-5 text-center space-y-2.5 shadow-md" style={cardStyle}>
                    <div className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: "var(--vk-heading)" }}>
                      {content.meta.country === "my" ? "DuitNow QR" : content.meta.country === "sg" ? "PayNow QR" : "QRIS Tanda Kasih"}
                    </div>
                    <MediaSlot src={content.gifts.personal_qris.image_url} label="Kode QRIS (1:1)" className="w-44 h-44 mx-auto rounded-xl" />
                  </div>
                )}
              </div>
            )}
          </Reveal>
        </section>
      )}

      {/* RSVP */}
      {content.sections.rsvp && (
        <section data-inv-sec="rsvp" className="relative z-10 px-5 py-13 text-center" style={BAND_STYLE}>
          <Reveal instant={instantReveal} className="max-w-[350px] mx-auto space-y-5">
            <SectionTitle script="Best Wish" sub={t("Doa restu & konfirmasi kehadiran")} onBand />
            <div
              className="rounded-[28px] p-5 text-left shadow-2xl space-y-4"
              style={{ backgroundColor: "var(--vk-surface)", border: "2px solid var(--vk-border-secondary)", color: "var(--vk-text)" }}
            >
              {!rsvpEnabled ? (
                <div className="text-center py-3 space-y-1.5">
                  <div className="text-xs font-bold">{t("Buku tamu aktif setelah undangan dipublikasikan")}</div>
                  <p className="text-[11px] leading-relaxed" style={{ color: "var(--vk-muted)" }}>
                    {t("Pada mode pratinjau, formulir kehadiran dan daftar ucapan belum bisa dipakai.")}
                  </p>
                </div>
              ) : (
                <>
                  <form onSubmit={handleRsvpSubmit} className="space-y-2.5">
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder={t("Nama Lengkap Anda")}
                      aria-label={t("Nama lengkap")}
                      className="w-full rounded-xl border px-3.5 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                      style={{ borderColor: "var(--vk-border-secondary)" }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={rsvpAttendance}
                        onChange={(e) => setRsvpAttendance(e.target.value as ThemeRsvpAttendanceCompat)}
                        aria-label={t("Kehadiran")}
                        className="rounded-xl border px-3 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                        style={{ borderColor: "var(--vk-border-secondary)" }}
                      >
                        <option value="Hadir">{t("Hadir")}</option>
                        <option value="Ragu">{t("Masih Ragu")}</option>
                        <option value="Tidak Hadir">{t("Berhalangan")}</option>
                      </select>
                      <select
                        value={rsvpPax}
                        onChange={(e) => setRsvpPax(Number(e.target.value))}
                        aria-label={t("Jumlah tamu")}
                        className="rounded-xl border px-3 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                        style={{ borderColor: "var(--vk-border-secondary)" }}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} {t("Orang")}
                          </option>
                        ))}
                      </select>
                    </div>
                    {dietaryEnabled(content) && (
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={dietChoice}
                          onChange={(e) => setDietChoice(e.target.value)}
                          aria-label={t("Pilihan makanan")}
                          className="rounded-xl border px-3 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                          style={{ borderColor: "var(--vk-border-secondary)" }}
                        >
                          {DIETARY_CHOICES.map((d) => (
                            <option key={d} value={d}>
                              {t(d)}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          maxLength={80}
                          value={dietNote}
                          onChange={(e) => setDietNote(e.target.value)}
                          placeholder={t("Catatan makanan (opsional)")}
                          aria-label={t("Catatan makanan (opsional)")}
                          className="rounded-xl border px-3 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                          style={{ borderColor: "var(--vk-border-secondary)" }}
                        />
                      </div>
                    )}
                    <textarea
                      rows={3}
                      required
                      maxLength={600}
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      placeholder={t("Tuliskan ucapan & doa Anda...")}
                      aria-label={t("Ucapan")}
                      className="w-full rounded-xl border px-3.5 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                      style={{ borderColor: "var(--vk-border-secondary)" }}
                    />
                      {voiceEnabled(content) && (
                        <VoiceNoteRecorder value={rsvpVoice} onChange={setRsvpVoice} borderColor={"var(--vk-border-secondary)"} disabled={submittingRsvp} />
                      )}
                    <button
                      type="submit"
                      disabled={submittingRsvp}
                      className="vk-btn-gradient w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-[0.14em] shadow-md cursor-pointer disabled:opacity-50"
                    >
                      {submittingRsvp ? t("Mengirim...") : t("Kirim Ucapan & Konfirmasi")}
                    </button>
                  </form>
                  {rsvps.length > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-black/10 max-h-64 overflow-y-auto pr-1">
                      {rsvps.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-2xl p-3.5 border space-y-1"
                          style={{ backgroundColor: "var(--vk-surface)", borderColor: "var(--vk-border-secondary)", color: "var(--vk-text)" }}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold">
                            <span className="truncate">{entry.guest_name}</span>
                            <span
                              className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                              style={{
                                backgroundColor: entry.attendance === "Hadir" ? "rgba(16,185,129,0.14)" : "rgba(148,163,184,0.2)",
                                color: entry.attendance === "Hadir" ? (kit.tone === "dark" ? "#6EE7B7" : "#065F46") : "var(--vk-muted)",
                              }}
                            >
                              {t(entry.attendance)} · {entry.pax} {t("org")}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: "var(--vk-muted)" }}>
                            {entry.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </Reveal>
        </section>
      )}

      {/* PENUTUP */}
      <section
        className={`relative z-10 text-center overflow-hidden ${kit.closingFrame ? "pt-10 pb-26" : "px-6 pt-13 pb-26"}`}
        style={{ backgroundColor: "var(--vk-bg-primary)", color: "var(--vk-heading)" }}
      >
        <Reveal instant={instantReveal} className={`relative z-10 space-y-5 ${kit.closingFrame ? "" : "max-w-[336px] mx-auto"}`}>
          {turutMengundang && (
            <div className={`rounded-2xl px-4 py-5 space-y-4 ${kit.closingFrame ? "mx-6 max-w-[336px] sm:mx-auto" : ""}`} style={cardStyle}>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--vk-accent)" }}>
                {t("Turut Mengundang")}
              </div>
              {turutMengundang.groups.map((group) => (
                <div key={group.label} className="space-y-1.5">
                  <div className="text-[11px] font-semibold italic opacity-80">{group.label}</div>
                  <ul className="space-y-1 text-xs leading-relaxed">
                    {group.names.map((name, idx) => (
                      <li key={`${group.label}-${idx}`}>{name}</li>
                    ))}
                  </ul>
                </div>
              ))}
              {turutMengundang.note && (
                <p className="text-xs leading-relaxed whitespace-pre-line">{turutMengundang.note}</p>
              )}
            </div>
          )}
          {kit.closingFrame ? (
            <ArtClosingStage frame={kit.closingFrame} photo={content.closing.photo_url}>
              <p className="text-sm leading-relaxed" style={{ color: "var(--vk-text)" }}>
                {tUser(content.closing.text)}
              </p>
              <div className="space-y-1 pt-1">
                <div className="text-[11px] uppercase tracking-[0.2em] opacity-80">{t("Kami yang berbahagia,")}</div>
                <div className="font-script text-[2.5rem] leading-tight" style={{ color: "var(--vk-accent)" }}>
                  {coupleTitle}
                </div>
              </div>
            </ArtClosingStage>
          ) : (
            <>
              <FramedPhoto frame={frame} src={content.closing.photo_url} fallbackSrc={FALLBACK_COUPLE} label="Foto Penutup" sizeClass="w-[76%] max-w-[300px] aspect-[4/5]" />
              <p className="text-sm leading-relaxed" style={{ color: "var(--vk-muted)" }}>
                {tUser(content.closing.text)}
              </p>
              <div className="space-y-1 pt-1">
                <div className="text-[11px] uppercase tracking-[0.2em] opacity-75">{t("Kami yang berbahagia,")}</div>
                <div className="font-script text-[2.5rem] leading-tight" style={{ color: "var(--vk-accent)" }}>
                  {coupleTitle}
                </div>
              </div>
            </>
          )}
          <Ornament src={assets.ornament} compact />
          {footerBrand.kind === "lite_vowli" && (
            <div className={`pt-4 border-t text-[11px] opacity-75 ${kit.closingFrame ? "mx-6" : ""}`} style={{ borderColor: "var(--vk-border-secondary)" }}>
              {t("Dibuat dengan")} <strong>Vowli</strong>
            </div>
          )}
          {footerBrand.kind === "whitelabel" && (
            <div className={`pt-4 border-t text-[11px] opacity-80 ${kit.closingFrame ? "mx-6" : ""}`} style={{ borderColor: "var(--vk-border-secondary)" }}>
              Diselenggarakan bersama <strong>{footerBrand.brand.brand_name}</strong>
              {footerBrand.brand.wa_number ? ` · ${footerBrand.brand.wa_number}` : ""}
            </div>
          )}
        </Reveal>
      </section>

      {/* TOMBOL MELAYANG: atas, gulir otomatis, musik */}
      {!isBuilder && (
        <div className="sticky bottom-20 float-right mr-3.5 z-30 flex flex-col items-center gap-2">
          {[
            { key: "top", label: t("Kembali ke atas"), icon: "↑", active: false, onClick: scrollToTop, show: true },
            {
              key: "auto",
              label: autoScrolling ? t("Hentikan gulir otomatis") : t("Mulai gulir otomatis"),
              icon: autoScrolling ? "❚❚" : "↓",
              active: autoScrolling,
              onClick: () => setAutoScrolling((v) => !v),
              show: true,
            },
            {
              key: "bgm",
              label: bgmPlaying ? t("Jeda musik latar") : t("Putar musik latar"),
              icon: bgmPlaying ? "♪" : "▶",
              active: bgmPlaying,
              onClick: togglePlayPause,
              show: bgmRuntimeActive && content.bgm.enabled,
            },
          ]
            .filter((b) => b.show)
            .map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={b.onClick}
                aria-label={b.label}
                title={b.label}
                className={`w-9 h-9 rounded-full shadow-lg flex items-center justify-center text-xs font-bold cursor-pointer ${
                  b.active ? "vk-btn-gradient" : "vk-btn-default"
                }`}
              >
                {b.icon}
              </button>
            ))}
        </div>
      )}

      {/* NAVIGASI BAWAH */}
      <nav
        aria-label={t("Navigasi seksi undangan")}
        className="sticky bottom-3 z-20 mx-3 px-2.5 py-2 rounded-full backdrop-blur-md shadow-xl flex items-center justify-around text-[10px] font-bold tracking-wide clear-both"
        style={{ backgroundColor: "var(--vk-btn-default-bg)", color: "var(--vk-btn-default-text)" }}
      >
        {[
          { key: "mempelai", label: t("Mempelai"), show: content.sections.brideGroom },
          { key: "acara", label: t("Acara"), show: content.sections.events },
          { key: "galeri", label: t("Galeri"), show: content.sections.gallery },
          { key: "gift", label: t("Gift"), show: content.sections.gift && hasGiftContent(content) },
          { key: "rsvp", label: "RSVP", show: content.sections.rsvp },
        ]
          .filter((n) => n.show)
          .map((n) => (
            <button
              key={n.key}
              type="button"
              onClick={() => scrollToSection(n.key)}
              className="px-2.5 py-1 rounded-full hover:bg-white/20 cursor-pointer"
            >
              {n.label}
            </button>
          ))}
      </nav>
    </div>
  );

  return (
    <div
      ref={rootRef}
      data-theme={kit.id}
      data-vm-root={!isBuilder && content.motion_enabled ? "" : undefined}
      style={paletteToVars(kit.palette, assets.background)}
      className="inv-root relative w-full overflow-x-clip"
    >
      {kit.effects?.snow && !isBuilder && (
        <div
          aria-hidden="true"
          className="vk-snow"
          data-mode={motionActive ? (isLowPowerDevice ? "lite" : "full") : "static"}
          style={
            {
              "--vk-snow-tile": `url(${kit.effects.snow.tile})`,
              "--vk-snow-static": kit.effects.snow.still ? `url(${kit.effects.snow.still})` : "none",
            } as CSSProperties
          }
        >
          <span className="vk-snow-a" />
          <span className="vk-snow-b" />
        </div>
      )}
      {kit.effects?.aurora && !isBuilder && motionActive && (
        <div
          aria-hidden="true"
          className="vk-aurora"
          data-mode={isLowPowerDevice ? "lite" : "full"}
          style={
            {
              "--vk-au-1": kit.effects.aurora.colors[0],
              "--vk-au-2": kit.effects.aurora.colors[1] ?? kit.effects.aurora.colors[0],
              "--vk-au-3": kit.effects.aurora.colors[2] ?? kit.effects.aurora.colors[0],
            } as CSSProperties
          }
        >
          <span className="vk-aurora-a" />
          <span className="vk-aurora-b" />
          <span className="vk-aurora-c" />
        </div>
      )}
      {kit.effects?.petals && !isBuilder && motionActive && (
        <KitPetals colors={kit.effects.petals.colors} count={kit.effects.petals.count ?? 14} lite={isLowPowerDevice} />
      )}
      {kit.effects?.mist && !isBuilder && motionActive && (
        <div
          aria-hidden="true"
          className="vk-mist"
          data-mode={isLowPowerDevice ? "lite" : "full"}
          style={{ "--vk-mist": kit.effects.mist.color } as CSSProperties}
        >
          <span className="vk-mist-a" />
          <span className="vk-mist-b" />
        </div>
      )}
      {kit.effects?.motes && !isBuilder && motionActive && (
        <KitMotes color={kit.effects.motes.color} count={kit.effects.motes.count ?? 18} lite={isLowPowerDevice} />
      )}
      {kit.effects?.leaves && !isBuilder && motionActive && (
        <KitPetals
          colors={kit.effects.leaves.colors}
          count={kit.effects.leaves.count ?? 12}
          lite={isLowPowerDevice}
          shape="leaf"
        />
      )}
      {kit.effects?.butterflies && !isBuilder && motionActive && (
        <KitButterflies
          color={kit.effects.butterflies.color}
          count={kit.effects.butterflies.count ?? 6}
          lite={isLowPowerDevice}
        />
      )}
      {kit.effects?.stars && !isBuilder && motionActive && (
        <KitStarSky
          color={kit.effects.stars.color}
          count={kit.effects.stars.count ?? 40}
          shooting={kit.effects.stars.shooting ?? 2}
          lite={isLowPowerDevice}
        />
      )}
      {kit.effects?.lanterns && !isBuilder && motionActive && (
        <KitLanternSky
          glow={kit.effects.lanterns.glow}
          count={kit.effects.lanterns.count ?? 14}
          fireflies={kit.effects.lanterns.fireflies ?? 16}
          lite={isLowPowerDevice}
        />
      )}
      <div className="vk-page-bg relative min-h-[680px]" style={{ color: "var(--vk-text)" }}>
        {bgmRuntimeActive && content.bgm.enabled && content.bgm.source === "youtube" && (
          <div ref={ytMountRef} aria-hidden="true" className="vowli-yt-bgm-host" />
        )}
        {mode === "preview" && (
          <div className="sticky top-0 z-40 bg-amber-300 text-stone-950 text-[10px] font-bold uppercase tracking-[0.16em] text-center py-1.5 px-3">
            {t("Pratinjau Draf 48 Jam · Belum Aktif")}
          </div>
        )}
        {isCoverOpened ? (
          <div className={bodyEntering ? "vk-body-enter" : undefined} style={gateLifting ? { position: "relative" } : undefined}>
            {gateLifting && (
              <div aria-hidden="true" className="vk-gate-lift absolute inset-x-0 top-0 z-30">
                {coverGate}
              </div>
            )}
            {body}
          </div>
        ) : (
          coverGate
        )}
      </div>

      {lightboxPhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("Pratinjau foto galeri")}
          className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxPhoto}
            alt={`Foto galeri ${lightboxIndex + 1}`}
            className="max-h-[80vh] max-w-full rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="flex items-center gap-4 mt-4 text-xs text-white" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxIndex((lightboxIndex - 1 + photoCount) % photoCount)}
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 font-semibold cursor-pointer"
            >
              ← Sebelumnya
            </button>
            <span className="tabular-nums">
              {lightboxIndex + 1} / {photoCount}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex((lightboxIndex + 1) % photoCount)}
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 font-semibold cursor-pointer"
            >
              {t("Berikutnya →")}
            </button>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="px-3.5 py-1.5 rounded-full bg-white text-stone-950 font-semibold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-950 text-white text-xs font-semibold shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}


/* ---------------------------------------------------------------------------
 * Efek lentera terbang + kunang-kunang (ThemeKit.effects.lanterns).
 * Posisi/ukuran/kecepatan dibuat dari angka acak ber-seed agar sama di server & klien.
 * ------------------------------------------------------------------------- */
function seededRandom(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function KitLanternSky({
  glow,
  count,
  fireflies,
  lite,
}: {
  glow: string;
  count: number;
  fireflies: number;
  lite: boolean;
}) {
  const lanternCount = lite ? Math.ceil(count / 2) : count;
  const flyCount = lite ? Math.ceil(fireflies / 2) : fireflies;
  const lanterns = useMemo(() => {
    const rnd = seededRandom(20271);
    return Array.from({ length: lanternCount }, (_, i) => {
      const dur = 22 + rnd() * 18;
      return {
        key: i,
        left: 4 + rnd() * 92,
        size: 11 + rnd() * 13,
        dur,
        delay: -rnd() * dur,
        sway: 6 + rnd() * 14,
        swayDur: 5 + rnd() * 4,
        opacity: 0.55 + rnd() * 0.4,
      };
    });
  }, [lanternCount]);
  const flies = useMemo(() => {
    const rnd = seededRandom(5813);
    return Array.from({ length: flyCount }, (_, i) => ({
      key: i,
      left: rnd() * 100,
      top: 35 + rnd() * 62,
      dur: 6 + rnd() * 6,
      delay: -rnd() * 8,
      dx: (rnd() - 0.5) * 60,
      dy: (rnd() - 0.5) * 50,
    }));
  }, [flyCount]);

  return (
    <div aria-hidden="true" className="vk-lanterns" style={{ "--vk-lantern-glow": glow } as CSSProperties}>
      {lanterns.map((l) => (
        <span
          key={`l${l.key}`}
          className="vk-lantern"
          style={
            {
              left: `${l.left}%`,
              "--vk-l-size": `${l.size.toFixed(1)}px`,
              "--vk-l-dur": `${l.dur.toFixed(1)}s`,
              "--vk-l-delay": `${l.delay.toFixed(1)}s`,
              "--vk-l-sway": `${l.sway.toFixed(1)}px`,
              "--vk-l-sway-dur": `${l.swayDur.toFixed(1)}s`,
              "--vk-l-opacity": l.opacity.toFixed(2),
            } as CSSProperties
          }
        >
          <i />
        </span>
      ))}
      {flies.map((f) => (
        <span
          key={`f${f.key}`}
          className="vk-firefly"
          style={
            {
              left: `${f.left.toFixed(1)}%`,
              top: `${f.top.toFixed(1)}%`,
              "--vk-f-dur": `${f.dur.toFixed(1)}s`,
              "--vk-f-delay": `${f.delay.toFixed(1)}s`,
              "--vk-f-dx": `${f.dx.toFixed(0)}px`,
              "--vk-f-dy": `${f.dy.toFixed(0)}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Efek langit malam: bintang berkelip + bintang jatuh (ThemeKit.effects.stars).
 * ------------------------------------------------------------------------- */
function KitStarSky({
  color,
  count,
  shooting,
  lite,
}: {
  color: string;
  count: number;
  shooting: number;
  lite: boolean;
}) {
  const starCount = lite ? Math.ceil(count / 2) : count;
  const shootCount = lite ? Math.min(1, shooting) : shooting;
  const stars = useMemo(() => {
    const rnd = seededRandom(7741);
    return Array.from({ length: starCount }, (_, i) => ({
      key: i,
      left: rnd() * 100,
      top: rnd() * 100,
      size: 1.5 + rnd() * 2.5,
      dur: 2.4 + rnd() * 3.6,
      delay: -rnd() * 6,
      sparkle: rnd() < 0.18,
    }));
  }, [starCount]);
  const shoots = useMemo(() => {
    const rnd = seededRandom(9127);
    return Array.from({ length: shootCount }, (_, i) => {
      const dur = 9 + rnd() * 7;
      return {
        key: i,
        left: 25 + rnd() * 70,
        top: rnd() * 35,
        dur,
        delay: 1.5 + i * (dur / Math.max(1, shootCount)) + rnd() * 2,
      };
    });
  }, [shootCount]);

  return (
    <div aria-hidden="true" className="vk-stars" style={{ "--vk-star-color": color } as CSSProperties}>
      {stars.map((st) => (
        <span
          key={`s${st.key}`}
          className={st.sparkle ? "vk-star vk-star-sparkle" : "vk-star"}
          style={
            {
              left: `${st.left.toFixed(1)}%`,
              top: `${st.top.toFixed(1)}%`,
              "--vk-s-size": `${(st.sparkle ? st.size * 3.2 : st.size).toFixed(1)}px`,
              "--vk-s-dur": `${st.dur.toFixed(1)}s`,
              "--vk-s-delay": `${st.delay.toFixed(1)}s`,
            } as CSSProperties
          }
        />
      ))}
      {shoots.map((sh) => (
        <span
          key={`m${sh.key}`}
          className="vk-shooting-star"
          style={
            {
              left: `${sh.left.toFixed(1)}%`,
              top: `${sh.top.toFixed(1)}%`,
              "--vk-m-dur": `${sh.dur.toFixed(1)}s`,
              "--vk-m-delay": `${sh.delay.toFixed(1)}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Efek kupu-kupu bercahaya (ThemeKit.effects.butterflies).
 * ------------------------------------------------------------------------- */
function KitButterflies({ color, count, lite }: { color: string; count: number; lite: boolean }) {
  const n = lite ? Math.ceil(count / 2) : count;
  const items = useMemo(() => {
    const rnd = seededRandom(3307);
    return Array.from({ length: n }, (_, i) => {
      const dur = 22 + rnd() * 16;
      return {
        key: i,
        left: 8 + rnd() * 80,
        top: 15 + rnd() * 70,
        size: 16 + rnd() * 10,
        path: ["a", "b", "c"][i % 3],
        dur,
        delay: -rnd() * dur,
        flap: 0.28 + rnd() * 0.18,
      };
    });
  }, [n]);

  return (
    <div aria-hidden="true" className="vk-butterflies" style={{ "--vk-bf-color": color } as CSSProperties}>
      {items.map((b) => (
        <span
          key={b.key}
          className={`vk-bf-path vk-bf-path-${b.path}`}
          style={
            {
              left: `${b.left.toFixed(1)}%`,
              top: `${b.top.toFixed(1)}%`,
              "--vk-bf-dur": `${b.dur.toFixed(1)}s`,
              "--vk-bf-delay": `${b.delay.toFixed(1)}s`,
            } as CSSProperties
          }
        >
          <span
            className="vk-bf"
            style={
              {
                "--vk-bf-size": `${b.size.toFixed(1)}px`,
                "--vk-bf-flap": `${b.flap.toFixed(2)}s`,
              } as CSSProperties
            }
          >
            <i className="vk-bf-wing vk-bf-left" />
            <i className="vk-bf-wing vk-bf-right" />
          </span>
        </span>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Efek kelopak bunga berguguran (ThemeKit.effects.petals).
 * ------------------------------------------------------------------------- */
function KitPetals({
  colors,
  count,
  lite,
  shape = "petal",
}: {
  colors: string[];
  count: number;
  lite: boolean;
  shape?: "petal" | "leaf";
}) {
  const n = lite ? Math.ceil(count / 2) : count;
  const isLeaf = shape === "leaf";
  const petals = useMemo(() => {
    const rnd = seededRandom(isLeaf ? 7919 : 6151);
    return Array.from({ length: n }, (_, i) => {
      const dur = 14 + rnd() * 12;
      return {
        key: i,
        left: rnd() * 100,
        size: isLeaf ? 14 + rnd() * 10 : 11 + rnd() * 8,
        color: colors[i % Math.max(1, colors.length)] ?? "#FFFFFF",
        dur,
        delay: -rnd() * dur,
        drift: (rnd() - 0.5) * 30,
        spin: 4 + rnd() * 4,
      };
    });
  }, [n, colors, isLeaf]);

  return (
    <div aria-hidden="true" className={isLeaf ? "vk-petals vk-leaves" : "vk-petals"}>
      {petals.map((p) => (
        <span
          key={p.key}
          className="vk-petal-fall"
          style={
            {
              left: `${p.left.toFixed(1)}%`,
              "--vk-p-dur": `${p.dur.toFixed(1)}s`,
              "--vk-p-delay": `${p.delay.toFixed(1)}s`,
              "--vk-p-drift": `${p.drift.toFixed(1)}vw`,
            } as CSSProperties
          }
        >
          <i
            className={isLeaf ? "vk-petal vk-leaf" : "vk-petal"}
            style={
              {
                "--vk-p-size": `${p.size.toFixed(1)}px`,
                "--vk-p-color": p.color,
                "--vk-p-spin": `${p.spin.toFixed(1)}s`,
              } as CSSProperties
            }
          />
        </span>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Efek butiran cahaya melayang naik (ThemeKit.effects.motes).
 * ------------------------------------------------------------------------- */
function KitMotes({ color, count, lite }: { color: string; count: number; lite: boolean }) {
  const n = lite ? Math.ceil(count / 2) : count;
  const motes = useMemo(() => {
    const rnd = seededRandom(4243);
    return Array.from({ length: n }, (_, i) => {
      const dur = 16 + rnd() * 14;
      return {
        key: i,
        left: rnd() * 100,
        size: 3 + rnd() * 4,
        dur,
        delay: -rnd() * dur,
        drift: (rnd() - 0.5) * 16,
        pulse: 2.5 + rnd() * 3,
      };
    });
  }, [n]);

  return (
    <div aria-hidden="true" className="vk-motes" style={{ "--vk-mote": color } as CSSProperties}>
      {motes.map((m) => (
        <span
          key={m.key}
          className="vk-mote"
          style={
            {
              left: `${m.left.toFixed(1)}%`,
              "--vk-m-size": `${m.size.toFixed(1)}px`,
              "--vk-m-dur": `${m.dur.toFixed(1)}s`,
              "--vk-m-delay": `${m.delay.toFixed(1)}s`,
              "--vk-m-drift": `${m.drift.toFixed(1)}vw`,
              "--vk-m-pulse": `${m.pulse.toFixed(1)}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
