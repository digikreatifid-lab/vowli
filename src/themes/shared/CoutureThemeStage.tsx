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

export type CoutureThemeVariant = "moon-navy" | "midnight-emerald" | "seraphine";

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

interface CouturePaletteSpec {
  id: CoutureThemeVariant;
  sceneImage: string;
  canvasBg: string;
  secondaryBandBg: string;
  deepestBg: string;
  textPrimary: string;
  textMuted: string;
  goldAccent: string;
  primaryButtonBg: string;
  primaryButtonFg: string;
  countdownBoxBg: string;
  countdownDigitColor: string;
  countdownLabelColor: string;
  eventArchBorder: string;
  eventArchScrim: string;
  eventArchInk: string;
  eventArchMuted: string;
  eventScriptColor: string;
  mapsPillBg: string;
  mapsPillFg: string;
  storyCardBg: string;
  storyCardBorder: string;
  storyCardInk: string;
  storyCardMuted: string;
  giftCardBg: string;
  giftCardBorder: string;
  giftCardInk: string;
  giftCardMuted: string;
  rsvpSectionBg: string;
  rsvpCardBg: string;
  rsvpCardBorder: string;
  rsvpInk: string;
  rsvpMuted: string;
  navBarBg: string;
  navBarBorder: string;
  navBarFg: string;
}

const COUTURE_SPECS: Readonly<Record<CoutureThemeVariant, CouturePaletteSpec>> = {
  "moon-navy": {
    id: "moon-navy",
    sceneImage: "/images/demo/moon-navy-scene.webp",
    canvasBg: "#21244F",
    secondaryBandBg: "#151735",
    deepestBg: "#0D0F26",
    textPrimary: "#FFFFFF",
    textMuted: "#CFD5EE",
    goldAccent: "#D7BB83",
    primaryButtonBg: "linear-gradient(90deg, #D7BB83 0%, #A38C5E 100%)",
    primaryButtonFg: "#FFFFFF",
    countdownBoxBg: "#B99A5C",
    countdownDigitColor: "#FFFFFF",
    countdownLabelColor: "#FFF8EA",
    eventArchBorder: "4px solid #141746",
    eventArchScrim: "rgba(255, 255, 255, 0.84)",
    eventArchInk: "#21244F",
    eventArchMuted: "#3E4378",
    eventScriptColor: "#141746",
    mapsPillBg: "#B99A5C",
    mapsPillFg: "#FFFFFF",
    storyCardBg: "rgba(13, 15, 38, 0.88)",
    storyCardBorder: "rgba(215, 187, 131, 0.34)",
    storyCardInk: "#FFFFFF",
    storyCardMuted: "#CFD5EE",
    giftCardBg: "rgba(255, 255, 255, 0.94)",
    giftCardBorder: "rgba(215, 187, 131, 0.65)",
    giftCardInk: "#21244F",
    giftCardMuted: "#4C5184",
    rsvpSectionBg: "#151735",
    rsvpCardBg: "#FFFCF3",
    rsvpCardBorder: "#D7BB83",
    rsvpInk: "#21244F",
    rsvpMuted: "#515682",
    navBarBg: "rgba(13, 15, 38, 0.92)",
    navBarBorder: "rgba(215, 187, 131, 0.32)",
    navBarFg: "#F8F3E8",
  },
  "midnight-emerald": {
    id: "midnight-emerald",
    sceneImage: "/images/demo/midnight-emerald-scene.webp",
    canvasBg: "#0E4440",
    secondaryBandBg: "#063B37",
    deepestBg: "#031311",
    textPrimary: "#FFFFFF",
    textMuted: "#CBE5E1",
    goldAccent: "#D7BB83",
    primaryButtonBg: "linear-gradient(90deg, #D7BB83 0%, #A38C5E 100%)",
    primaryButtonFg: "#FFFFFF",
    countdownBoxBg: "#B99A5C",
    countdownDigitColor: "#FFFFFF",
    countdownLabelColor: "#FFF8EA",
    eventArchBorder: "4px solid #D7BB83",
    eventArchScrim: "rgba(6, 59, 55, 0.84)",
    eventArchInk: "#FFFFFF",
    eventArchMuted: "#D5ECE8",
    eventScriptColor: "#F3DDB0",
    mapsPillBg: "linear-gradient(90deg, #D7BB83 0%, #A38C5E 100%)",
    mapsPillFg: "#FFFFFF",
    storyCardBg: "rgba(8, 34, 32, 0.88)",
    storyCardBorder: "rgba(215, 187, 131, 0.42)",
    storyCardInk: "#FFFFFF",
    storyCardMuted: "#CBE5E1",
    giftCardBg: "linear-gradient(135deg, rgba(6, 59, 55, 0.96) 0%, rgba(3, 25, 23, 0.96) 100%)",
    giftCardBorder: "rgba(215, 187, 131, 0.62)",
    giftCardInk: "#FFFFFF",
    giftCardMuted: "#CBE5E1",
    rsvpSectionBg: "#082220",
    rsvpCardBg: "#FFFCF3",
    rsvpCardBorder: "#D7BB83",
    rsvpInk: "#082220",
    rsvpMuted: "#365B57",
    navBarBg: "rgba(3, 19, 17, 0.92)",
    navBarBorder: "rgba(215, 187, 131, 0.35)",
    navBarFg: "#F8F3E8",
  },
  seraphine: {
    id: "seraphine",
    sceneImage: "/images/demo/seraphine-toile-scene.webp",
    canvasBg: "#FBF8FA",
    secondaryBandBg: "#EEF1FA",
    deepestBg: "#3F4B6B",
    textPrimary: "#4B587A",
    textMuted: "#687597",
    goldAccent: "#B69050",
    primaryButtonBg: "linear-gradient(135deg, #8094C9 0%, #E4B9C9 100%)",
    primaryButtonFg: "#FFFFFF",
    countdownBoxBg: "#FFFFFF",
    countdownDigitColor: "#5C3E2A",
    countdownLabelColor: "#687597",
    eventArchBorder: "4px double #4B587A",
    eventArchScrim: "rgba(251, 248, 250, 0.93)",
    eventArchInk: "#4B587A",
    eventArchMuted: "#667396",
    eventScriptColor: "#B69050",
    mapsPillBg: "linear-gradient(135deg, #8094C9 0%, #E4B9C9 100%)",
    mapsPillFg: "#FFFFFF",
    storyCardBg: "#FFF4F3",
    storyCardBorder: "#D8C2CE",
    storyCardInk: "#4B587A",
    storyCardMuted: "#687597",
    giftCardBg: "linear-gradient(135deg, #FFFFFF 0%, #F4F5FC 100%)",
    giftCardBorder: "#8094C9",
    giftCardInk: "#4B587A",
    giftCardMuted: "#687597",
    rsvpSectionBg: "linear-gradient(180deg, #4B587A 0%, #8094C9 100%)",
    rsvpCardBg: "#FBF8FA",
    rsvpCardBorder: "#D5DCF0",
    rsvpInk: "#4B587A",
    rsvpMuted: "#687597",
    navBarBg: "rgba(75, 88, 122, 0.94)",
    navBarBorder: "rgba(228, 185, 201, 0.45)",
    navBarFg: "#FFFFFF",
  },
};

const STAR_NODES: ReadonlyArray<{ top: string; left: string; size: number; dur: string; delay: string }> = [
  { top: "7%", left: "14%", size: 4, dur: "3.8s", delay: "0.2s" },
  { top: "12%", left: "82%", size: 5, dur: "4.6s", delay: "1.1s" },
  { top: "21%", left: "24%", size: 3, dur: "5.1s", delay: "0.7s" },
  { top: "18%", left: "68%", size: 4, dur: "4.2s", delay: "1.9s" },
  { top: "32%", left: "11%", size: 3, dur: "4.9s", delay: "2.3s" },
  { top: "29%", left: "89%", size: 4, dur: "3.9s", delay: "0.5s" },
];

function CelestialMoonFiligreeSvg({ color = "#D7BB83" }: { color?: string }) {
  return (
    <svg
      width="156"
      height="34"
      viewBox="0 0 156 34"
      fill="none"
      aria-hidden="true"
      className="mx-auto select-none"
    >
      <path
        d="M8 17H54M102 17H148"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <circle cx="58" cy="17" r="2" fill={color} fillOpacity="0.8" />
      <circle cx="98" cy="17" r="2" fill={color} fillOpacity="0.8" />
      <path
        d="M82.5 8.5C78.2 9.4 75 13.2 75 17.8C75 23.1 79.3 27.4 84.6 27.4C86.9 27.4 89 26.6 90.6 25.2C88.8 28.1 85.5 30 81.8 30C76.1 30 71.5 25.4 71.5 19.7C71.5 13.8 76.4 9 82.5 8.5Z"
        fill={color}
      />
      <path
        d="M85 11L86.1 13.9L89 15L86.1 16.1L85 19L83.9 16.1L81 15L83.9 13.9L85 11Z"
        fill={color}
      />
    </svg>
  );
}

function GoldCameoMirrorCrestSvg({ color = "#D7BB83" }: { color?: string }) {
  return (
    <svg
      width="124"
      height="66"
      viewBox="0 0 124 66"
      fill="none"
      aria-hidden="true"
      className="mx-auto select-none"
    >
      <ellipse cx="62" cy="35" rx="22" ry="25" stroke={color} strokeWidth="1.8" />
      <ellipse
        cx="62"
        cy="35"
        rx="18"
        ry="21"
        stroke={color}
        strokeWidth="0.9"
        strokeDasharray="2 2"
      />
      <path
        d="M62 5L65.5 10.5L71 8.5L68.5 14H55.5L53 8.5L58.5 10.5L62 5Z"
        fill={color}
      />
      <path
        d="M39 35C29 35 24 27 16 28C22 33 25 41 37 40"
        stroke={color}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M85 35C95 35 100 27 108 28C102 33 99 41 87 40"
        stroke={color}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M36 28C28 22 21 21 12 23M88 28C96 22 103 21 112 23"
        stroke={color}
        strokeWidth="1"
        strokeOpacity="0.72"
        strokeLinecap="round"
      />
      <path
        d="M57 35L62 27L67 35L62 43L57 35Z"
        stroke={color}
        strokeWidth="1.2"
        fill={color}
        fillOpacity="0.18"
      />
    </svg>
  );
}

function ToileFairytaleCrestSvg({ color = "#4B587A" }: { color?: string }) {
  return (
    <svg
      width="148"
      height="32"
      viewBox="0 0 148 32"
      fill="none"
      aria-hidden="true"
      className="mx-auto select-none"
    >
      <path d="M10 16H54M94 16H138" stroke={color} strokeWidth="1" strokeOpacity="0.5" />
      <path d="M18 19H54M94 19H130" stroke={color} strokeWidth="0.7" strokeOpacity="0.35" />
      <path
        d="M74 6C77.5 11 82 13.5 87 16C82 18.5 77.5 21 74 26C70.5 21 66 18.5 61 16C66 13.5 70.5 11 74 6Z"
        stroke={color}
        strokeWidth="1.3"
        fill="#E4B9C9"
        fillOpacity="0.35"
      />
      <circle cx="74" cy="16" r="2.2" fill={color} />
    </svg>
  );
}

function SeraphineBouquetSpray({ compact = false }: { compact?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`${compact ? "w-48 h-24" : "w-64 h-32"} mx-auto select-none pointer-events-none vowli-seraphine-sway`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/demo/seraphine-bouquet.webp"
        alt=""
        className="w-full h-full object-contain vowli-watercolor-blend"
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

function EmvGoldChipSvg() {
  return (
    <svg width="38" height="28" viewBox="0 0 38 28" fill="none" aria-hidden="true">
      <rect x="0.75" y="0.75" width="36.5" height="26.5" rx="5.25" fill="url(#emvGrad)" stroke="#9A7D46" strokeWidth="1.2" />
      <path d="M13 1V27M25 1V27M1 10H13M25 10H37M1 18H13M25 18H37" stroke="#8C6E39" strokeWidth="0.9" strokeOpacity="0.75" />
      <rect x="13" y="7" width="12" height="14" rx="2.5" stroke="#8C6E39" strokeWidth="0.9" />
      <defs>
        <linearGradient id="emvGrad" x1="0" y1="0" x2="38" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2DFB3" />
          <stop offset="0.52" stopColor="#D7BB83" />
          <stop offset="1" stopColor="#A98B52" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function CoutureMediaSlot({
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
      className={`${className} border border-dashed border-white/30 bg-black/15 flex flex-col items-center justify-center text-center p-3 select-none`}
    >
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80">
        Slot Foto
      </span>
      <span className="text-[11px] mt-0.5 opacity-70">{label}</span>
    </div>
  );
}

function RevealBlock({
  variant,
  instant,
  className = "",
  children,
}: {
  variant: CoutureThemeVariant;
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
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -24px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [instant]);

  const baseClass =
    variant === "seraphine" ? "vowli-couture-reveal-spring" : "vowli-couture-reveal";

  return (
    <div
      ref={ref}
      className={`${baseClass} ${visible ? "vowli-couture-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

function CoutureAtmGiftCard({
  bank,
  holder,
  number,
  spec,
  motionActive,
  onCopy,
}: {
  bank: string;
  holder: string;
  number: string;
  spec: CouturePaletteSpec;
  motionActive: boolean;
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
    const rx = (-ny * 11).toFixed(2);
    const ry = (nx * 11).toFixed(2);
    const sheenX = ((nx + 0.5) * 100).toFixed(1);

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      cardRef.current.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      cardRef.current.style.setProperty("--sheen-x", `${sheenX}%`);
    });
  }

  function handlePointerLeave() {
    if (!cardRef.current) return;
    cardRef.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative overflow-hidden rounded-2xl p-5 shadow-lg transition-transform duration-200 ease-out"
      style={{
        background: spec.giftCardBg,
        border:
          spec.id === "seraphine"
            ? `3px double ${spec.giftCardBorder}`
            : `1.5px solid ${spec.giftCardBorder}`,
        color: spec.giftCardInk,
        ["--sheen-x" as string]: "50%",
      }}
    >
      {/* Subtle geometric card watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full border opacity-15"
        style={{ borderColor: spec.goldAccent }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -bottom-10 w-32 h-32 rounded-full border opacity-15"
        style={{ borderColor: spec.goldAccent }}
      />

      {motionActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            background:
              "linear-gradient(115deg, transparent 22%, rgba(255,255,255,0.85) var(--sheen-x), transparent 78%)",
          }}
        />
      )}

      <div className="relative space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <EmvGoldChipSvg />
          <span
            className="font-editorial text-lg font-bold tracking-[0.12em] uppercase"
            style={{ color: spec.id === "midnight-emerald" ? "#F3DDB0" : spec.giftCardInk }}
          >
            {bank}
          </span>
        </div>

        <div className="pt-1">
          <div className="text-[10px] uppercase tracking-[0.2em] opacity-70">{t("Nomor Rekening")}</div>
          <div className="font-mono-tabular text-lg font-bold tracking-[0.14em] mt-0.5">
            {number}
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 pt-1">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.16em] opacity-70">{t("Atas Nama")}</div>
            <div className="text-xs font-semibold truncate">{holder}</div>
          </div>

          <button
            type="button"
            onClick={() => onCopy(number, t("Nomor rekening {bank} disalin", { bank }))}
            className="px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wide shadow-sm shrink-0 cursor-pointer transition hover:opacity-95"
            style={{
              background: spec.primaryButtonBg,
              color: spec.primaryButtonFg,
            }}
          >
            {t("Salin Rekening")}
          </button>
        </div>
      </div>
    </div>
  );
}

function CoutureYoutubeEmbed({
  url,
  title,
  aspect,
}: {
  url: string | null;
  title: string;
  aspect: "16:9" | "9:16";
}) {
  const { t, tUser, fmtDate } = useGuest();
  const videoId = extractYoutubeId(url);
  const frameClass =
    aspect === "9:16"
      ? "w-56 aspect-[9/16] mx-auto rounded-2xl overflow-hidden bg-stone-950 border border-white/20 shadow-lg"
      : "w-full aspect-video rounded-2xl overflow-hidden bg-stone-950 border border-white/20 shadow-lg";

  if (!videoId) {
    return (
      <div
        className={`${frameClass} flex flex-col items-center justify-center p-5 text-center text-stone-200`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-widest opacity-70">
          {aspect === "9:16" ? "9:16 Vertical Film" : "16:9 Wedding Cinema"}
        </span>
        <span className="text-xs font-medium mt-2">{title}</span>
        <span className="text-[11px] text-stone-400 mt-1">
          {t("Tempel tautan YouTube yang valid pada Studio Builder.")}
        </span>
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

export interface CoutureThemeStageProps extends ThemeRendererProps {
  variant: CoutureThemeVariant;
  themeVars: CSSProperties;
}

export function CoutureThemeStage({
  content,
  guestName,
  mode,
  rsvpEnabled,
  rsvps = [],
  footerBrand,
  forceOpenCover,
  onCoverOpen,
  onSubmitRsvp,
  variant,
  themeVars,
}: CoutureThemeStageProps) {
  const { t, tUser, fmtDate } = useGuest();
  const spec = COUTURE_SPECS[variant];
  const isSeraphine = variant === "seraphine";

  const [internalOpened, setInternalOpened] = useState(false);
  const [gateUnveiling, setGateUnveiling] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isLowPowerDevice, setIsLowPowerDevice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [giftDrawerOpen, setGiftDrawerOpen] = useState(mode === "builder");
  const [autoScrolling, setAutoScrolling] = useState(false);

  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState<ThemeRsvpAttendanceCompat>("Hadir");
  const [rsvpPax, setRsvpPax] = useState(2);
  const [dietChoice, setDietChoice] = useState<string>(DIETARY_CHOICES[0]);
  const [dietNote, setDietNote] = useState("");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [submittingRsvp, setSubmittingRsvp] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroSceneRef = useRef<HTMLDivElement | null>(null);

  const bgmRuntimeActive = mode !== "builder";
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
  const allowTwinkle = motionActive && !isLowPowerDevice && !isSeraphine;
  const isCoverOpened = forceOpenCover ?? internalOpened;
  const instantReveal = mode === "builder" || !motionActive;
  const turutMengundang = getTurutMengundangView(content);
  // Sampul wajib menutup layar penuh di HP (tanpa sisa strip di bawah). Di builder tetap 680px
  // karena 100svh mengikuti jendela browser, bukan bingkai ponsel pratinjau.
  const coverMinHeightClass =
    mode === "builder" ? "min-h-[680px]" : "min-h-[max(680px,100svh)] sm:min-h-screen";

  // 2.5D Hero Illustration Scroll Parallax (GPU translate3d only)
  useEffect(() => {
    if (!motionActive || !isCoverOpened || mode === "builder") return;
    let rafId: number | null = null;

    function updateSceneParallax() {
      rafId = null;
      if (!heroSceneRef.current) return;
      const yOffset = Math.min(72, window.scrollY * 0.16);
      heroSceneRef.current.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0) scale(1.04)`;
    }

    function onScroll() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateSceneParallax);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isCoverOpened, mode, motionActive]);

  // Smooth Reader Auto-Scroll (Floating Down Arrow Toggle)
  useEffect(() => {
    if (!autoScrolling || !isCoverOpened || mode === "builder") return;
    let rafId = 0;
    let lastTs = performance.now();

    function step(now: number) {
      const dt = Math.min(48, now - lastTs);
      lastTs = now;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= maxScroll - 4) {
        setAutoScrolling(false);
        return;
      }
      window.scrollBy(0, (dt / 16.67) * 0.85);
      rafId = window.requestAnimationFrame(step);
    }

    function stopOnManualInteract() {
      setAutoScrolling(false);
    }

    rafId = window.requestAnimationFrame(step);
    window.addEventListener("wheel", stopOnManualInteract, { passive: true });
    window.addEventListener("touchstart", stopOnManualInteract, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", stopOnManualInteract);
      window.removeEventListener("touchstart", stopOnManualInteract);
    };
  }, [autoScrolling, isCoverOpened, mode]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((curr) =>
          curr === null ? null : (curr + 1) % Math.max(1, content.gallery.photos.length),
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((curr) =>
          curr === null
            ? null
            : (curr - 1 + content.gallery.photos.length) %
              Math.max(1, content.gallery.photos.length),
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [content.gallery.photos.length, lightboxIndex]);

  const coupleTitle = useMemo(
    () => formatCoupleNickTitle(content.couple, content.couple_order),
    [content.couple, content.couple_order],
  );

  const orderedProfiles = useMemo(() => {
    const brideEntry = {
      roleLabel: "The Bride",
      indoRole: "Mempelai Wanita",
      person: content.couple.bride,
      fallbackPhoto: "/images/demo/bride-portrait.webp",
    };
    const groomEntry = {
      roleLabel: "The Groom",
      indoRole: "Mempelai Pria",
      person: content.couple.groom,
      fallbackPhoto: "/images/demo/groom-portrait.webp",
    };
    return content.couple_order === "groom_first"
      ? [groomEntry, brideEntry]
      : [brideEntry, groomEntry];
  }, [content.couple, content.couple_order]);

  function showTransientNotice(notice: string) {
    setCopiedNotice(notice);
    window.setTimeout(() => setCopiedNotice(null), 2200);
  }

  function copyValue(val: string, notice: string) {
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
        // Abaikan
      }
      document.body.removeChild(ta);
    }
    showTransientNotice(notice);
  }

  function handleOpenCoverClick() {
    // Wajib dipanggil sinkron di dalam user gesture untuk iOS Safari & WhatsApp WebView
    startFromUserGesture();
    onCoverOpen?.();

    if (motionActive) {
      setGateUnveiling(true);
      window.setTimeout(() => {
        setInternalOpened(true);
        setGateUnveiling(false);
      }, 620);
    } else {
      setInternalOpened(true);
    }
  }

  function scrollToSection(sectionKey: string) {
    setAutoScrolling(false);
    const container = rootRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[data-inv-sec="${sectionKey}"]`);
    target?.scrollIntoView({ behavior: motionActive ? "smooth" : "auto", block: "start" });
  }

  function scrollToTop() {
    setAutoScrolling(false);
    if (mode === "builder") {
      rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: motionActive ? "smooth" : "auto" });
    }
  }

  async function handleRsvpFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rsvpEnabled || !onSubmitRsvp) return;
    setSubmittingRsvp(true);
    try {
      await onSubmitRsvp({
        guest_name: rsvpName,
        attendance: rsvpAttendance,
        pax: rsvpPax,
        message: rsvpMessage,
        ...(dietaryEnabled(content) ? { dietary: buildDietaryValue(dietChoice, dietNote) } : {}),
      });
      setRsvpName("");
      setRsvpMessage("");
      showTransientNotice("Ucapan & konfirmasi kehadiran terkirim");
    } catch (err) {
      showTransientNotice(
        err instanceof Error ? err.message : t("Gagal mengirim konfirmasi RSVP."),
      );
    } finally {
      setSubmittingRsvp(false);
    }
  }

  const activeEvents = content.events.filter((ev) => ev.enabled);
  const activeLightboxPhoto =
    lightboxIndex !== null ? (content.gallery.photos[lightboxIndex] ?? null) : null;

  function renderSignatureCrest(overrideColor?: string) {
    if (variant === "midnight-emerald") {
      return <GoldCameoMirrorCrestSvg color={overrideColor ?? spec.goldAccent} />;
    }
    if (variant === "seraphine") {
      return <ToileFairytaleCrestSvg color={overrideColor ?? "#4B587A"} />;
    }
    return <CelestialMoonFiligreeSvg color={overrideColor ?? spec.goldAccent} />;
  }

  return (
    <div
      ref={rootRef}
      data-theme={variant}
      data-vm-root={mode !== "builder" && content.motion_enabled ? "" : undefined}
      style={{
        ...themeVars,
        backgroundColor: spec.canvasBg,
        color: spec.textPrimary,
      }}
      className="inv-root relative min-h-[680px] w-full overflow-x-clip selection:bg-amber-200/30"
    >
      {/* Host YouTube IFrame API 1px x 1px (opacity: 0; pointer-events: none — BUKAN display:none) */}
      {bgmRuntimeActive && content.bgm.enabled && content.bgm.source === "youtube" && (
        <div ref={ytMountRef} aria-hidden="true" className="vowli-yt-bgm-host" />
      )}

      {mode === "preview" && (
        <div className="sticky top-0 z-40 bg-amber-300 text-stone-950 text-[10px] font-bold uppercase tracking-[0.16em] text-center py-1.5 px-3">
          {t("Pratinjau Draf 48 Jam · Belum Aktif")}
        </div>
      )}

      {/* ====================================================================
          SECTION 0: BESPOKE COVER GATE
          - Seraphine: Light Toile de Jouy Fairytale Double-Oval Medallion
          - Moon Navy & Midnight Emerald: Full-Bleed Dark Editorial Portrait
         ==================================================================== */}
      {!isCoverOpened ? (
        isSeraphine ? (
          <section
            className={`cover-stage relative ${coverMinHeightClass} flex flex-col justify-between items-center text-center px-5 pt-8 pb-6 overflow-hidden`}
            style={{ backgroundColor: "#FBF8FA", color: "#4B587A" }}
          >
            {/* Toile de Jouy Fairytale Castle Illustration Backdrop */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={spec.sceneImage}
              alt=""
              aria-hidden="true"
              data-vm="bg"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 44%, rgba(251,248,250,0.45) 0%, rgba(251,248,250,0.88) 82%)",
              }}
            />

            <div
              className="relative z-10 w-full max-w-[348px] my-auto transition-all duration-600"
              style={{
                opacity: gateUnveiling ? 0 : 1,
                transform: gateUnveiling ? "translate3d(0, -18px, 0) scale(1.04)" : "scale(1)",
              }}
            >
              {/* Signature Double-Oval Toile Medallion */}
              <div
                className="rounded-[200px] px-6 pt-10 pb-9 shadow-[0_22px_50px_rgba(75,88,122,0.14)] backdrop-blur-xs space-y-3.5"
                style={{
                  backgroundColor: "rgba(251, 248, 250, 0.88)",
                  border: "4px double #4B587A",
                }}
              >
                <div data-vm="1" className="font-editorial font-small-caps text-xs tracking-[0.26em] uppercase text-[#4B587A]">
                  {content.cover.label_top || "The Wedding Of"}
                </div>

                {/* Double-Bordered Oval Couple Portrait */}
                <div
                  data-vm="2"
                  className="w-40 h-52 mx-auto p-1.5 rounded-full bg-white shadow-sm"
                  style={{ border: "4px double #4B587A" }}
                >
                  <CoutureMediaSlot
                    src={content.cover.photo_url}
                    fallbackSrc="/images/demo/hero-couple.webp"
                    label="Foto Sampul"
                    priority={true}
                    className="w-full h-full rounded-full"
                  />
                </div>

                <div data-vm="3" className="font-script text-3xl leading-none" style={{ color: "#B69050" }}>
                  {t("Save the Date")}
                </div>

                <h1 data-vm="4" className="font-editorial font-small-caps text-3xl sm:text-[2.15rem] font-semibold tracking-[0.08em] leading-tight text-[#4B587A]">
                  {coupleTitle}
                </h1>

                <div data-vm="5" className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#687597]">
                  {fmtDate(content.hero_date)}
                </div>

                <div data-vm="6" className="pt-2 border-t border-[#4B587A]/18 space-y-2.5">
                  <div className="text-[11px] text-[#687597]">
                    {t("Kepada Yth. Bapak/Ibu/Saudara/i")}
                  </div>
                  <div className="font-editorial text-lg font-bold text-[#4B587A] break-words">
                    {guestName || t("Tamu Undangan")}
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenCoverClick}
                    data-vm="7"
                    className="w-full py-2.5 px-5 rounded-full text-xs font-bold tracking-[0.12em] uppercase text-white shadow-md transition hover:opacity-95 cursor-pointer"
                    style={{
                      background: spec.primaryButtonBg,
                    }}
                  >
                    {tUser(content.cover.button_text)}
                  </button>
                </div>
              </div>

              <div data-vm="8" className="-mt-4">
                <SeraphineBouquetSpray compact />
              </div>
            </div>
          </section>
        ) : (
          <section
            className={`cover-stage relative ${coverMinHeightClass} flex flex-col justify-between items-center text-center px-6 py-11 overflow-hidden`}
            style={{ backgroundColor: spec.deepestBg, color: "#FFFFFF" }}
          >
            {/* Full-Bleed Dark Editorial Couple Photo (with Theme Scene Fallback) */}
            <div
              data-vm="bg"
              className="pointer-events-none absolute inset-0 transition-transform duration-700"
              style={{
                transform: gateUnveiling ? "scale(1.08)" : "scale(1.01)",
              }}
            >
              <CoutureMediaSlot
                src={content.cover.photo_url}
                fallbackSrc={spec.sceneImage}
                label="Foto Sampul"
                priority={true}
                className="w-full h-full"
              />
            </div>

            {/* Luxury Multi-Stop Dark-to-Theme Scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  variant === "midnight-emerald"
                    ? "linear-gradient(180deg, rgba(3,19,17,0.58) 0%, rgba(6,59,55,0.22) 42%, rgba(3,19,17,0.88) 76%, #031311 100%)"
                    : "linear-gradient(180deg, rgba(13,15,38,0.58) 0%, rgba(20,23,70,0.22) 42%, rgba(20,23,70,0.88) 76%, #21244F 100%)",
              }}
            />

            {/* Subtle Gold Hairline Inner Frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-[28px] border"
              style={{ borderColor: "rgba(215, 187, 131, 0.34)" }}
            />

            <div
              className="relative z-10 w-full flex-1 flex flex-col justify-between items-center transition-all duration-600"
              style={{
                opacity: gateUnveiling ? 0 : 1,
                transform: gateUnveiling ? "translate3d(0, -16px, 0) scale(1.03)" : "scale(1)",
              }}
            >
              {/* Top Editorial Title */}
              <div className="pt-4 space-y-2">
                <div data-vm="1" className="font-script text-3xl leading-none" style={{ color: "#F3DFB5" }}>
                  The Wedding of
                </div>
                <h1 data-vm="4" className="font-editorial text-2xl sm:text-[1.75rem] font-semibold uppercase tracking-[0.2em] text-white">
                  {coupleTitle}
                </h1>
                <div data-vm="5" className="pt-1">{renderSignatureCrest("#D7BB83")}</div>
              </div>

              {/* Lower-Third Guest Stage & Metallic Gold CTA */}
              <div data-vm="6" className="w-full max-w-[315px] rounded-3xl px-6 py-5 backdrop-blur-md border space-y-3 shadow-2xl"
                style={{
                  backgroundColor:
                    variant === "midnight-emerald"
                      ? "rgba(3, 19, 17, 0.62)"
                      : "rgba(13, 15, 38, 0.62)",
                  borderColor: "rgba(215, 187, 131, 0.4)",
                }}
              >
                <div className="text-[11px] tracking-[0.14em] uppercase text-white/80">
                  {fmtDate(content.hero_date)}
                </div>
                <div className="h-px w-16 mx-auto bg-[#D7BB83]/45" />
                <div className="text-xs text-white/80">{t("Kepada Yth. Bapak/Ibu/Saudara/i")}</div>
                <div className="font-editorial text-xl font-semibold text-white break-words">
                  {guestName || t("Tamu Undangan")}
                </div>
                <button
                  type="button"
                  onClick={handleOpenCoverClick}
                    data-vm="7"
                  className="w-full py-3 px-6 rounded-full text-xs font-bold uppercase tracking-[0.15em] text-white shadow-lg transition hover:opacity-95 cursor-pointer"
                  style={{
                    background: spec.primaryButtonBg,
                  }}
                >
                  {tUser(content.cover.button_text)}
                </button>
              </div>
            </div>
          </section>
        )
      ) : (
        <div className="relative">
          {/* ================================================================
              SECTION 1: BESPOKE ILLUSTRATED HERO
             ================================================================ */}
          <section className="relative overflow-hidden px-6 pt-12 pb-14 text-center">
            {/* Illustrated Scene Layer with 2.5D Scroll Parallax */}
            <div
              ref={heroSceneRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 will-change-transform"
              style={{ transform: "scale(1.04)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={spec.sceneImage}
                alt=""
                className="w-full h-full object-cover"
                loading="eager"
              />
            </div>

            {/* Scene-to-Canvas Seamless Atmosphere Fade */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isSeraphine
                  ? "linear-gradient(180deg, rgba(251,248,250,0.38) 0%, rgba(251,248,250,0.68) 68%, #FBF8FA 100%)"
                  : variant === "midnight-emerald"
                    ? "linear-gradient(180deg, rgba(3,19,17,0.34) 0%, rgba(14,68,64,0.58) 70%, #0E4440 100%)"
                    : "linear-gradient(180deg, rgba(13,15,38,0.32) 0%, rgba(33,36,79,0.58) 70%, #21244F 100%)",
              }}
            />

            {/* Starry Night Shimmer Nodes (Moon Navy & Midnight Emerald) */}
            {allowTwinkle &&
              STAR_NODES.map((star, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className="vowli-star-twinkle pointer-events-none absolute rounded-full bg-[#FFF5D6]"
                  style={{
                    top: star.top,
                    left: star.left,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    ["--twinkle-dur" as string]: star.dur,
                    ["--twinkle-delay" as string]: star.delay,
                  }}
                />
              ))}

            <RevealBlock variant={variant} instant={instantReveal} className="relative z-10 space-y-4">
              {renderSignatureCrest()}

              <div
                className={
                  isSeraphine
                    ? "font-editorial font-small-caps text-xs tracking-[0.26em] uppercase text-[#4B587A]"
                    : "font-script text-3xl text-[#F4DFB4]"
                }
              >
                {isSeraphine ? content.cover.label_top : "The Wedding of"}
              </div>

              {/* Signature Hero Portrait Frame per Theme */}
              {isSeraphine ? (
                <div
                  className="w-48 h-64 mx-auto p-2 rounded-full bg-white/90 shadow-lg"
                  style={{ border: "4px double #4B587A" }}
                >
                  <CoutureMediaSlot
                    src={content.cover.photo_url}
                    fallbackSrc="/images/demo/hero-couple.webp"
                    label="Foto Utama Mempelai"
                    priority={true}
                    className="w-full h-full rounded-full"
                  />
                </div>
              ) : variant === "midnight-emerald" ? (
                <div
                  className="w-50 h-66 mx-auto p-1.5 rounded-t-[160px] rounded-b-3xl bg-[#063B37]/75 shadow-2xl"
                  style={{ border: "3px solid #D7BB83" }}
                >
                  <CoutureMediaSlot
                    src={content.cover.photo_url}
                    fallbackSrc="/images/demo/hero-couple.webp"
                    label="Foto Utama Mempelai"
                    priority={true}
                    className="w-full h-full rounded-t-[152px] rounded-b-2xl"
                  />
                </div>
              ) : (
                <div
                  className="w-48 h-64 mx-auto p-1.5 rounded-full bg-[#141746]/80 shadow-2xl ring-1 ring-white/35"
                  style={{ border: "2.5px solid #D7BB83" }}
                >
                  <CoutureMediaSlot
                    src={content.cover.photo_url}
                    fallbackSrc="/images/demo/hero-couple.webp"
                    label="Foto Utama Mempelai"
                    priority={true}
                    className="w-full h-full rounded-full"
                  />
                </div>
              )}

              <h1
                className={
                  isSeraphine
                    ? "font-editorial font-small-caps text-4xl font-semibold tracking-[0.06em] pt-1 text-[#4B587A]"
                    : "font-editorial text-4xl sm:text-[2.65rem] font-semibold tracking-wide pt-1 text-white"
                }
              >
                {coupleTitle}
              </h1>

              <p
                className="text-xs font-semibold tracking-[0.2em] uppercase"
                style={{ color: spec.textMuted }}
              >
                {fmtDate(content.hero_date)}
              </p>

              {isSeraphine && (
                <div className="pt-1">
                  <SeraphineBouquetSpray compact />
                </div>
              )}
            </RevealBlock>
          </section>

          {/* ================================================================
              SECTION 2: OUR JOURNEY / QUOTE & SCRIPTURE
             ================================================================ */}
          {content.sections.quote && (
            <section
              className="relative z-10 px-6 py-11 text-center"
              style={{ backgroundColor: spec.secondaryBandBg }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[348px] mx-auto space-y-4"
              >
                <div
                  className="font-script text-4xl leading-none"
                  style={{ color: isSeraphine ? "#B69050" : "#D7BB83" }}
                >
                  Our Journey
                </div>

                <div
                  className="rounded-[28px] overflow-hidden p-5 space-y-4 shadow-lg"
                  style={{
                    backgroundColor: isSeraphine
                      ? "#FBF8FA"
                      : variant === "midnight-emerald"
                        ? "rgba(8, 34, 32, 0.85)"
                        : "rgba(13, 15, 38, 0.78)",
                    border: isSeraphine
                      ? "3px double #4B587A"
                      : "1px solid rgba(215, 187, 131, 0.36)",
                  }}
                >
                  {content.quote.photo_url && (
                    <CoutureMediaSlot
                      src={content.quote.photo_url}
                      label="Foto Kutipan"
                      className={
                        content.quote.photo_shape === "portrait"
                          ? "block w-[70%] mx-auto aspect-[3/4] rounded-2xl"
                          : "w-full h-40 rounded-2xl"
                      }
                    />
                  )}
                  <p
                    className="font-editorial italic text-base leading-relaxed"
                    style={{ color: spec.textPrimary }}
                  >
                    {content.quote.text}
                  </p>
                  <div
                    className="text-xs font-bold tracking-[0.14em] uppercase"
                    style={{ color: spec.goldAccent }}
                  >
                    {content.quote.ref}
                  </div>
                </div>
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 3: BRIDE & GROOM PROFILES
             ================================================================ */}
          {content.sections.brideGroom && (
            <section
              data-inv-sec="mempelai"
              className="relative z-10 px-6 py-13 text-center"
              style={{ backgroundColor: spec.canvasBg }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[348px] mx-auto space-y-8"
              >
                <div className="space-y-2">
                  {renderSignatureCrest()}
                  <div
                    className="font-script text-4xl leading-none pt-1"
                    style={{ color: isSeraphine ? "#B69050" : "#F3DFB5" }}
                  >
                    The Bride &amp; Groom
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: spec.textMuted }}>
                    {t("Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami:")}
                  </p>
                </div>

                <div className="space-y-7">
                  {orderedProfiles.map((entry, idx) => (
                    <div key={entry.indoRole} className="space-y-3.5">
                      {idx === 1 && (
                        <div
                          className="font-editorial italic text-6xl leading-none py-2 select-none"
                          style={{ color: spec.goldAccent }}
                        >
                          &amp;
                        </div>
                      )}

                      {/* Portrait Frame */}
                      <div
                        className="w-44 h-58 mx-auto p-1.5 rounded-full shadow-xl"
                        style={{
                          backgroundColor: isSeraphine
                            ? "#FFFFFF"
                            : "rgba(255, 255, 255, 0.06)",
                          border: isSeraphine
                            ? "4px double #4B587A"
                            : variant === "midnight-emerald"
                              ? "3px solid #D7BB83"
                              : "2.5px solid #D7BB83",
                        }}
                      >
                        <CoutureMediaSlot
                          src={entry.person.photo_url}
                          fallbackSrc={entry.fallbackPhoto}
                          label={`Potret ${entry.indoRole}`}
                          className="w-full h-full rounded-full"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div
                          className="font-script text-3xl leading-none"
                          style={{ color: spec.goldAccent }}
                        >
                          {entry.person.nick}
                        </div>
                        <h3
                          className={
                            isSeraphine
                              ? "font-editorial font-small-caps text-2xl font-bold tracking-[0.05em] text-[#4B587A]"
                              : "font-editorial text-2xl font-semibold text-white"
                          }
                        >
                          {entry.person.full}
                        </h3>
                        <p
                          className="text-xs max-w-[270px] mx-auto leading-relaxed"
                          style={{ color: spec.textMuted }}
                        >
                          {tUser(entry.person.parents)}
                        </p>
                      </div>

                      {entry.person.ig && (() => {
                        const ig = resolveInstagram(entry.person.ig);
                        const cls = "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-semibold tracking-wide transition cursor-pointer";
                        const style: CSSProperties = isSeraphine
                          ? { backgroundColor: "#E4B9C9", color: "#3F2B38" }
                          : { backgroundColor: "transparent", border: "1px solid rgba(255, 254, 254, 0.65)", color: "#FFFFFF" };
                        return ig ? (
                          <a href={ig.url} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
                            <span>Instagram · @{ig.handle}</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => copyValue(entry.person.ig, `Akun ${entry.person.ig} disalin`)}
                            className={cls}
                            style={style}
                          >
                            <span>Instagram · {entry.person.ig}</span>
                          </button>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 4: SAVE THE DATE COUNTDOWN & STADIUM ARCH EVENT CARDS
             ================================================================ */}
          {content.sections.events && (
            <section
              data-inv-sec="acara"
              className="relative z-10 px-5 py-13 text-center overflow-hidden"
              style={{
                background: isSeraphine
                  ? "linear-gradient(180deg, #4B587A 0%, #8094C9 100%)"
                  : spec.secondaryBandBg,
                color: "#FFFFFF",
              }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[352px] mx-auto space-y-6"
              >
                <div className="space-y-2">
                  {renderSignatureCrest(isSeraphine ? "#F4E5C8" : "#D7BB83")}
                  <h2 className="font-script text-[2.65rem] leading-none text-white pt-1">
                    Save The Date
                  </h2>
                  <p className="text-xs tracking-[0.16em] uppercase text-white/80">
                    {fmtDate(content.hero_date)}
                  </p>
                </div>

                {/* 4 Signature Countdown Tiles */}
                <CountdownTiles
                  heroDate={content.hero_date}
                  utcOffset={TIMEZONE_OFFSETS[content.timezone].utcOffset}
                  tileStyle={{ backgroundColor: spec.countdownBoxBg }}
                  digitStyle={{ color: spec.countdownDigitColor }}
                  labelStyle={{ color: spec.countdownLabelColor }}
                />

                {/* Bespoke Stadium / Capsule / Toile Arch Event Cards */}
                <div className="space-y-5 pt-2">
                  {activeEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`relative overflow-hidden shadow-2xl px-6 py-11 ${
                        isSeraphine
                          ? "rounded-t-[160px] rounded-b-[36px]"
                          : "rounded-[180px]"
                      }`}
                      style={{
                        border: spec.eventArchBorder,
                        color: spec.eventArchInk,
                      }}
                    >
                      {/* Scene Artwork Inside Every Event Arch Card */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={spec.sceneImage}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 backdrop-blur-[2px]"
                        style={{ backgroundColor: spec.eventArchScrim }}
                      />

                      <div className="relative z-10 space-y-2.5">
                        <h3
                          className="font-script text-[2.4rem] leading-tight"
                          style={{ color: spec.eventScriptColor }}
                        >
                          {tUser(ev.title)}
                        </h3>

                        <div className="h-px w-16 mx-auto bg-current opacity-20" />

                        <div className="font-editorial text-lg font-bold">
                          {fmtDate(ev.date)}
                        </div>
                        <div
                          className="text-xs font-semibold tracking-wider uppercase"
                          style={{ color: spec.eventArchMuted }}
                        >
                          {t("Pukul")} {tUser(ev.time)} {content.timezone}
                        </div>

                        <div className="pt-1.5 space-y-1">
                          <div className="text-xs font-bold uppercase tracking-wide">
                            {ev.venue}
                          </div>
                          <p
                            className="text-xs leading-relaxed max-w-[245px] mx-auto"
                            style={{ color: spec.eventArchMuted }}
                          >
                            {ev.address}
                          </p>
                        </div>

                        <div className="pt-3 flex flex-col items-center gap-2">
                          {ev.maps_url && (
                            <a
                              href={ev.maps_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm transition hover:opacity-95"
                              style={{
                                background: spec.mapsPillBg,
                                color: spec.mapsPillFg,
                              }}
                            >
                              {t("Petunjuk Google Maps")}
                            </a>
                          )}
                          <a
                            href={buildGoogleCalendarUrl({
                              event: ev,
                              coupleTitle,
                              timezone: content.timezone,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-1.5 rounded-full text-[11px] font-semibold border transition hover:opacity-85"
                            style={{
                              borderColor: "currentColor",
                              color: spec.eventArchInk,
                            }}
                          >
                            {t("+ Simpan ke Kalender")}
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 5: LIVE STREAMING
             ================================================================ */}
          {content.sections.liveStreaming && content.live_streaming.enabled && (
            <section
              className="relative z-10 px-6 py-11 text-center"
              style={{ backgroundColor: spec.canvasBg }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[348px] mx-auto space-y-4"
              >
                <div
                  className="font-script text-4xl leading-none"
                  style={{ color: isSeraphine ? "#B69050" : "#F3DFB5" }}
                >
                  Live Streaming
                </div>
                <p className="text-xs leading-relaxed" style={{ color: spec.textMuted }}>
                  {t("Saksikan momen sakral pernikahan kami secara daring melalui siaran langsung berikut:")}
                </p>

                <div
                  className="rounded-3xl p-4 space-y-3 shadow-xl"
                  style={{
                    backgroundColor: spec.storyCardBg,
                    border: `1px solid ${spec.storyCardBorder}`,
                  }}
                >
                  <CoutureYoutubeEmbed
                    url={content.live_streaming.url}
                    title={`Live Streaming ${coupleTitle}`}
                    aspect="16:9"
                  />

                  {content.live_streaming.url && (
                    <div className="flex justify-center gap-2 pt-1">
                      <a
                        href={content.live_streaming.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider text-white"
                        style={{ background: spec.primaryButtonBg }}
                      >
                        {t("Buka Siaran")}
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          copyValue(content.live_streaming.url, t("Tautan live streaming disalin"))
                        }
                        className="px-4 py-2 rounded-full text-[11px] font-semibold border cursor-pointer"
                        style={{
                          borderColor: spec.storyCardBorder,
                          color: spec.storyCardInk,
                        }}
                      >
                        {t("Salin Link")}
                      </button>
                    </div>
                  )}
                </div>
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 6: LOVE STORY TIMELINE
             ================================================================ */}
          {content.sections.loveStory && content.love_story.chapters.length > 0 && (
            <section
              className="relative z-10 px-6 py-12"
              style={{
                backgroundColor: isSeraphine ? "#FFF4F3" : spec.deepestBg,
              }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[348px] mx-auto space-y-5"
              >
                <div className="text-center space-y-1.5">
                  {renderSignatureCrest()}
                  <h2
                    className="font-script text-4xl leading-none pt-1"
                    style={{ color: isSeraphine ? "#4B587A" : "#F3DFB5" }}
                  >
                    Love Story
                  </h2>
                </div>

                {content.love_story.photo_url && (
                  <div
                    className="p-1.5 rounded-2xl shadow-lg"
                    style={{ border: `1.5px solid ${spec.storyCardBorder}` }}
                  >
                    <CoutureMediaSlot
                      src={content.love_story.photo_url}
                      label="Foto Perjalanan Cinta"
                      className={
                        content.love_story.photo_aspect === "portrait"
                          ? "w-48 h-60 mx-auto rounded-xl"
                          : "w-full h-44 rounded-xl"
                      }
                    />
                  </div>
                )}

                <div className="space-y-3.5">
                  {content.love_story.chapters.map((chapter, idx) => (
                    <div
                      key={`${chapter.title}-${idx}`}
                      className="rounded-2xl p-5 space-y-1.5 shadow-md"
                      style={{
                        backgroundColor: isSeraphine ? "#FFFFFF" : spec.storyCardBg,
                        border: isSeraphine
                          ? "2px double #4B587A"
                          : `1px solid ${spec.storyCardBorder}`,
                        color: spec.storyCardInk,
                      }}
                    >
                      <div
                        className="font-editorial text-sm font-bold uppercase tracking-[0.14em]"
                        style={{ color: spec.goldAccent }}
                      >
                        {chapter.title}
                      </div>
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: spec.storyCardMuted }}
                      >
                        {chapter.body}
                      </p>
                    </div>
                  ))}
                </div>
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 7: EDITORIAL GALLERY & PREWEDDING FILM
             ================================================================ */}
          {content.sections.gallery && (
            <section
              data-inv-sec="galeri"
              className="relative z-10 px-6 py-12 text-center"
              style={{ backgroundColor: spec.canvasBg }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[348px] mx-auto space-y-5"
              >
                <div className="space-y-1">
                  <h2
                    className="font-script text-4xl leading-none"
                    style={{ color: isSeraphine ? "#B69050" : "#F3DFB5" }}
                  >
                    Our Moments
                  </h2>
                  <p className="text-[11px] tracking-[0.16em] uppercase" style={{ color: spec.textMuted }}>
                    {t("Potret Kebahagiaan Kami")}
                  </p>
                </div>

                {content.gallery.photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {content.gallery.photos.map((photoUrl, idx) => {
                      const photoCount = content.gallery.photos.length;
                      const hasFeatured = photoCount >= 3;
                      const isFeaturedWide = idx === 0 && hasFeatured;
                      // Foto terakhir yang tersisa sendirian di grid 2 kolom dilebarkan agar tidak ada slot kosong.
                      const gridCount = hasFeatured ? photoCount - 1 : photoCount;
                      const isOrphanLast = idx === photoCount - 1 && gridCount % 2 === 1 && !isFeaturedWide;
                      const spanWide = isFeaturedWide || isOrphanLast;
                      return (
                        <button
                          key={`${photoUrl}-${idx}`}
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className={`group relative overflow-hidden rounded-2xl shadow-md cursor-pointer focus:outline-none ${
                            spanWide ? "col-span-2" : ""
                          }`}
                          style={{
                            border: isSeraphine
                              ? "2px solid rgba(75, 88, 122, 0.25)"
                              : "1px solid rgba(215, 187, 131, 0.35)",
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={`Galeri ${coupleTitle} ${idx + 1}`}
                            className={`w-full ${
                              spanWide ? "h-52" : "h-40"
                            } object-cover transition-transform duration-500 group-hover:scale-105`}
                            loading="lazy"
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {[1, 2, 3, 4].map((slot) => (
                      <CoutureMediaSlot
                        key={slot}
                        src={null}
                        label={`Galeri ${slot}`}
                        className="h-32 rounded-2xl"
                      />
                    ))}
                  </div>
                )}

                {content.gallery.youtube_url && (
                  <div className="pt-2 space-y-2">
                    <div
                      className="text-[10px] font-bold uppercase tracking-[0.2em]"
                      style={{ color: spec.goldAccent }}
                    >
                      Prewedding Film
                    </div>
                    <CoutureYoutubeEmbed
                      url={content.gallery.youtube_url}
                      title={`Film Prewedding ${coupleTitle}`}
                      aspect={content.gallery.video_aspect}
                    />
                  </div>
                )}
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 8: EXPANDABLE WEDDING GIFT / TANDA KASIH DRAWER + EMV CARDS
             ================================================================ */}
          {content.sections.gift && hasGiftContent(content) && (
            <section
              data-inv-sec="gift"
              className="relative z-10 px-6 py-12 text-center"
              style={{ backgroundColor: spec.secondaryBandBg }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[348px] mx-auto space-y-4"
              >
                {renderSignatureCrest()}

                <h2
                  className="font-script text-4xl leading-none pt-1"
                  style={{ color: isSeraphine ? "#B69050" : "#F3DFB5" }}
                >
                  Wedding Gift
                </h2>

                <p className="text-xs leading-relaxed" style={{ color: spec.textMuted }}>
                  Doa restu Bapak/Ibu/Saudara/i merupakan karunia terindah bagi kami. Apabila
                  hendak mengirimkan tanda kasih, silakan tekan tombol di bawah ini:
                </p>

                <button
                  type="button"
                  aria-expanded={giftDrawerOpen}
                  onClick={() => setGiftDrawerOpen((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-[0.14em] text-white shadow-lg transition hover:opacity-95 cursor-pointer"
                  style={{ background: spec.primaryButtonBg }}
                >
                  <span>{giftDrawerOpen ? t("Tutup Amplop Digital") : t("Kirim Tanda Kasih")}</span>
                  <span aria-hidden="true">{giftDrawerOpen ? "▴" : "▾"}</span>
                </button>

                {giftDrawerOpen && (
                  <div className="space-y-3.5 pt-2 text-left">
                    {content.gifts.banks.map((bankItem, idx) => (
                      <CoutureAtmGiftCard
                        key={`${bankItem.bank}-${idx}`}
                        bank={bankItem.bank}
                        holder={bankItem.holder}
                        number={bankItem.number}
                        spec={spec}
                        motionActive={motionActive}
                        onCopy={copyValue}
                      />
                    ))}

                    {content.gifts.physical_kado.enabled && (
                      <div
                        className="rounded-2xl p-5 space-y-2 shadow-md"
                        style={{
                          background: spec.giftCardBg,
                          border:
                            spec.id === "seraphine"
                              ? `3px double ${spec.giftCardBorder}`
                              : `1.5px solid ${spec.giftCardBorder}`,
                          color: spec.giftCardInk,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-[0.14em]">
                            {t("Kirim Kado Fisik")}
                          </span>
                          <span className="text-[10px] uppercase tracking-widest opacity-70">
                            {t("Alamat Penerima")}
                          </span>
                        </div>
                        <div className="text-xs font-bold">{content.gifts.physical_kado.name}</div>
                        <p
                          className="text-xs leading-relaxed"
                          style={{ color: spec.giftCardMuted }}
                        >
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
                          className="mt-1 px-4 py-1.5 rounded-full text-[11px] font-bold text-white cursor-pointer"
                          style={{ background: spec.primaryButtonBg }}
                        >
                          {t("Salin Alamat")}
                        </button>
                      </div>
                    )}

                    {content.gifts.personal_qris.enabled && (
                      <div
                        className="rounded-2xl p-5 text-center space-y-2.5 shadow-md"
                        style={{
                          background: spec.giftCardBg,
                          border: `1.5px solid ${spec.giftCardBorder}`,
                          color: spec.giftCardInk,
                        }}
                      >
                        <div className="text-xs font-bold uppercase tracking-[0.16em]">
                          {content.meta.country === "my" ? "DuitNow QR" : content.meta.country === "sg" ? "PayNow QR" : "QRIS Tanda Kasih"}
                        </div>
                        <CoutureMediaSlot
                          src={content.gifts.personal_qris.image_url}
                          label="Kode QRIS (1:1)"
                          className="w-44 h-44 mx-auto rounded-xl"
                        />
                      </div>
                    )}
                  </div>
                )}
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 9: BEST WISH — BUKU TAMU & RSVP (#FFFCF3 Cream / Slate Band)
             ================================================================ */}
          {content.sections.rsvp && (
            <section
              data-inv-sec="rsvp"
              className="relative z-10 px-5 py-13 text-center"
              style={{ background: spec.rsvpSectionBg }}
            >
              <RevealBlock
                variant={variant}
                instant={instantReveal}
                className="max-w-[350px] mx-auto space-y-5"
              >
                <div className="space-y-2">
                  {renderSignatureCrest(isSeraphine ? "#F4E5C8" : "#D7BB83")}
                  <h2 className="font-script text-[2.5rem] leading-none text-white pt-1">
                    Best Wish
                  </h2>
                  <p className="text-xs text-white/82">
                    {t("Kirimkan doa restu dan konfirmasi kehadiran Anda untuk kedua mempelai")}
                  </p>
                </div>

                {/* High-Contrast Cream (#FFFCF3) / Alabaster Card */}
                <div
                  className="rounded-[28px] p-5 text-left shadow-2xl space-y-4"
                  style={{
                    backgroundColor: spec.rsvpCardBg,
                    border: `2px solid ${spec.rsvpCardBorder}`,
                    color: spec.rsvpInk,
                  }}
                >
                  {!rsvpEnabled ? (
                    <div className="text-center py-3 space-y-1.5">
                      <div className="text-xs font-bold">
                        {t("Buku Tamu Terkunci pada Mode Pratinjau")}
                      </div>
                      <p
                        className="text-[11px] leading-relaxed"
                        style={{ color: spec.rsvpMuted }}
                      >
                        Formulir konfirmasi kehadiran dan daftar ucapan aktif otomatis setelah
                        undangan dipublikasikan.
                      </p>
                    </div>
                  ) : (
                    <>
                      <form onSubmit={handleRsvpFormSubmit} className="space-y-2.5">
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={rsvpName}
                          onChange={(e) => setRsvpName(e.target.value)}
                          placeholder={t("Nama Lengkap Anda")}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                          style={{ borderColor: spec.rsvpCardBorder }}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={rsvpAttendance}
                            onChange={(e) =>
                              setRsvpAttendance(e.target.value as ThemeRsvpAttendanceCompat)
                            }
                            className="rounded-xl border px-3 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                            style={{ borderColor: spec.rsvpCardBorder }}
                          >
                            <option value="Hadir">{t("Hadir")}</option>
                            <option value="Ragu">{t("Masih Ragu")}</option>
                            <option value="Tidak Hadir">{t("Berhalangan")}</option>
                          </select>
                          <select
                            value={rsvpPax}
                            onChange={(e) => setRsvpPax(Number(e.target.value))}
                            className="rounded-xl border px-3 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                            style={{ borderColor: spec.rsvpCardBorder }}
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
                              style={{ borderColor: spec.rsvpCardBorder }}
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
                              style={{ borderColor: spec.rsvpCardBorder }}
                            />
                          </div>
                        )}
                        <textarea
                          rows={3}
                          required
                          maxLength={600}
                          value={rsvpMessage}
                          onChange={(e) => setRsvpMessage(e.target.value)}
                          placeholder={t("Tuliskan ucapan & doa terbaik Anda...")}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-xs bg-white text-slate-900 focus:outline-none"
                          style={{ borderColor: spec.rsvpCardBorder }}
                        />
                        <button
                          type="submit"
                          disabled={submittingRsvp}
                          className="w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-[0.14em] text-white shadow-md cursor-pointer disabled:opacity-50"
                          style={{ background: spec.primaryButtonBg }}
                        >
                          {submittingRsvp ? t("Mengirim...") : t("Kirim Ucapan & Konfirmasi")}
                        </button>
                      </form>

                      {rsvps.length > 0 && (
                        <div className="space-y-2.5 pt-2 border-t border-black/10 max-h-64 overflow-y-auto pr-1">
                          {rsvps.map((entry) => (
                            <div
                              key={entry.id}
                              className="rounded-2xl bg-white p-3.5 border border-black/8 space-y-1 shadow-2xs"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                                <span className="truncate">{entry.guest_name}</span>
                                <span
                                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                                  style={{
                                    backgroundColor:
                                      entry.attendance === "Hadir"
                                        ? "rgba(16, 185, 129, 0.14)"
                                        : "rgba(148, 163, 184, 0.2)",
                                    color:
                                      entry.attendance === "Hadir" ? "#065F46" : spec.rsvpMuted,
                                  }}
                                >
                                  {t(entry.attendance)} · {entry.pax} {t("org")}
                                </span>
                              </div>
                              <p
                                className="text-xs leading-relaxed"
                                style={{ color: spec.rsvpMuted }}
                              >
                                {entry.message}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </RevealBlock>
            </section>
          )}

          {/* ================================================================
              SECTION 10: CLOSING PORTRAIT, TURUT MENGUNDANG & FOOTER
             ================================================================ */}
          <section
            className="relative z-10 px-6 pt-13 pb-26 text-center overflow-hidden"
            style={{
              backgroundColor: isSeraphine ? "#FBF8FA" : spec.deepestBg,
              color: isSeraphine ? "#4B587A" : "#FFFFFF",
            }}
          >
            {/* Subtle Illustrated Backdrop */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={spec.sceneImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-24"
              loading="lazy"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isSeraphine
                  ? "linear-gradient(180deg, #FBF8FA 0%, rgba(251,248,250,0.78) 50%, #EEF1FA 100%)"
                  : `linear-gradient(180deg, ${spec.deepestBg} 0%, transparent 45%, ${spec.deepestBg} 100%)`,
              }}
            />

            <RevealBlock
              variant={variant}
              instant={instantReveal}
              className="relative z-10 max-w-[336px] mx-auto space-y-5"
            >
              {turutMengundang && (
                <div
                  className="rounded-2xl px-4 py-5 space-y-4 backdrop-blur-xs"
                  style={{
                    backgroundColor: isSeraphine
                      ? "rgba(255,255,255,0.88)"
                      : "rgba(255,255,255,0.06)",
                    border: isSeraphine
                      ? "2px double #4B587A"
                      : "1px solid rgba(215,187,131,0.32)",
                  }}
                >
                  <div
                    className="text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: spec.goldAccent }}
                  >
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
                    <p className="text-xs leading-relaxed whitespace-pre-line">
                      {turutMengundang.note}
                    </p>
                  )}
                </div>
              )}

              {/* Arch / Oval Closing Portrait */}
              <div
                className={`w-44 h-56 mx-auto p-1.5 shadow-xl ${
                  isSeraphine ? "rounded-full bg-white" : "rounded-t-[160px] rounded-b-2xl bg-white/8"
                }`}
                style={{
                  border: isSeraphine ? "4px double #4B587A" : "2.5px solid #D7BB83",
                }}
              >
                <CoutureMediaSlot
                  src={content.closing.photo_url}
                  fallbackSrc="/images/demo/hero-couple.webp"
                  label="Foto Penutup"
                  className={`w-full h-full ${
                    isSeraphine ? "rounded-full" : "rounded-t-[152px] rounded-b-xl"
                  }`}
                />
              </div>

              <p
                className="text-xs leading-relaxed"
                style={{ color: isSeraphine ? "#687597" : "rgba(255,255,255,0.82)" }}
              >
                {tUser(content.closing.text)}
              </p>

              <div className="space-y-1 pt-1">
                <div className="text-[11px] uppercase tracking-[0.2em] opacity-75">
                  {t("Kami yang berbahagia,")}
                </div>
                <div className="font-script text-[2.5rem] leading-tight" style={{ color: spec.goldAccent }}>
                  {coupleTitle}
                </div>
              </div>

              {isSeraphine && <SeraphineBouquetSpray compact />}

              {footerBrand.kind === "lite_vowli" && (
                <div className="pt-4 border-t border-current/15 text-[11px] opacity-75">
                  {t("Dibuat dengan")} <strong>Vowli</strong>
                </div>
              )}

              {footerBrand.kind === "whitelabel" && (
                <div className="pt-4 border-t border-current/15 text-[11px] opacity-80">
                  Diselenggarakan bersama <strong>{footerBrand.brand.brand_name}</strong>
                  {footerBrand.brand.wa_number ? ` · ${footerBrand.brand.wa_number}` : ""}
                </div>
              )}
            </RevealBlock>
          </section>

          {/* ================================================================
              SIGNATURE FLOATING READER CONTROLS (AUTO-SCROLL ↓ / TOP ↑ / BGM ♪)
             ================================================================ */}
          {mode !== "builder" && (
            <div className="sticky bottom-16 float-right mr-3.5 z-30 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={scrollToTop}
                aria-label={t("Kembali ke atas")}
                title={t("Kembali ke atas")}
                className="w-9 h-9 rounded-full shadow-lg flex items-center justify-center text-xs font-bold border backdrop-blur-md cursor-pointer transition hover:scale-105"
                style={{
                  backgroundColor: spec.navBarBg,
                  borderColor: spec.navBarBorder,
                  color: spec.navBarFg,
                }}
              >
                ↑
              </button>

              <button
                type="button"
                onClick={() => setAutoScrolling((prev) => !prev)}
                aria-label={autoScrolling ? t("Hentikan gulir otomatis") : t("Mulai gulir otomatis")}
                title={autoScrolling ? t("Hentikan Auto-Scroll") : t("Auto-Scroll Undangan")}
                className="w-9 h-9 rounded-full shadow-lg flex items-center justify-center text-xs font-bold border backdrop-blur-md cursor-pointer transition hover:scale-105"
                style={{
                  background: autoScrolling ? spec.primaryButtonBg : spec.navBarBg,
                  borderColor: spec.navBarBorder,
                  color: "#FFFFFF",
                }}
              >
                {autoScrolling ? "❚❚" : "↓"}
              </button>

              {bgmRuntimeActive && content.bgm.enabled && (
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={bgmPlaying ? t("Jeda musik latar") : t("Putar musik latar")}
                  title={bgmPlaying ? t("Jeda musik") : t("Putar musik")}
                  className="w-9 h-9 rounded-full shadow-lg flex items-center justify-center text-xs font-bold border backdrop-blur-md cursor-pointer transition hover:scale-105"
                  style={{
                    background: bgmPlaying ? spec.primaryButtonBg : spec.navBarBg,
                    borderColor: spec.navBarBorder,
                    color: "#FFFFFF",
                  }}
                >
                  {bgmPlaying ? "♪" : "▶"}
                </button>
              )}
            </div>
          )}

          {/* Sticky Bottom Section Navigation */}
          <nav
            aria-label={t("Navigasi Seksi Undangan")}
            className="sticky bottom-3 z-20 mx-3 px-2.5 py-2 rounded-full border backdrop-blur-md shadow-xl flex items-center justify-around text-[10px] font-bold tracking-wide clear-both"
            style={{
              backgroundColor: spec.navBarBg,
              borderColor: spec.navBarBorder,
              color: spec.navBarFg,
            }}
          >
            {content.sections.brideGroom && (
              <button
                type="button"
                onClick={() => scrollToSection("mempelai")}
                className="px-2.5 py-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                {t("Mempelai")}
              </button>
            )}
            {content.sections.events && (
              <button
                type="button"
                onClick={() => scrollToSection("acara")}
                className="px-2.5 py-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                {t("Acara")}
              </button>
            )}
            {content.sections.gallery && (
              <button
                type="button"
                onClick={() => scrollToSection("galeri")}
                className="px-2.5 py-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                {t("Galeri")}
              </button>
            )}
            {content.sections.gift && hasGiftContent(content) && (
              <button
                type="button"
                onClick={() => scrollToSection("gift")}
                className="px-2.5 py-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                {t("Gift")}
              </button>
            )}
            {content.sections.rsvp && (
              <button
                type="button"
                onClick={() => scrollToSection("rsvp")}
                className="px-2.5 py-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                RSVP
              </button>
            )}
          </nav>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {activeLightboxPhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("Pratinjau Foto Galeri")}
          className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeLightboxPhoto}
            alt={`Foto galeri ${lightboxIndex + 1}`}
            className="max-h-[80vh] max-w-full rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <div
            className="flex items-center gap-4 mt-4 text-xs text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() =>
                setLightboxIndex(
                  (lightboxIndex - 1 + content.gallery.photos.length) %
                    content.gallery.photos.length,
                )
              }
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 font-semibold cursor-pointer"
            >
              ← Sebelumnya
            </button>
            <span className="tabular-nums">
              {lightboxIndex + 1} / {content.gallery.photos.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((lightboxIndex + 1) % content.gallery.photos.length)
              }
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

      {copiedNotice && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-950 text-white text-xs font-semibold shadow-xl"
        >
          {copiedNotice}
        </div>
      )}
    </div>
  );
}
