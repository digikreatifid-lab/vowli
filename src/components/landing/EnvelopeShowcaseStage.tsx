"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Amplop undangan interaktif (CSS murni, tanpa WebGL): segel lilin dengan inisial
 * mempelai, tutup amplop terbuka, lalu kartu undangan bergambar tema asli terangkat keluar.
 * Nama di kartu mengikuti ketikan pengunjung.
 */

interface PaperFinish {
  id: string;
  label: string;
  stage: string;
  floor: string;
  hint: string;
  back: string;
  left: string;
  right: string;
  bottom: string;
  flap: string;
  liner: string;
  seal: string;
  sealDeep: string;
  sealInk: string;
  art: string;
}

const FINISHES: ReadonlyArray<PaperFinish> = [
  {
    id: "gading",
    label: "Gading",
    stage: "radial-gradient(120% 90% at 50% 20%, #F8F3E8 0%, #E9DEC6 100%)",
    floor: "rgba(92, 70, 38, 0.28)",
    hint: "#6B5A3E",
    back: "#D9CCAE",
    left: "#EDE2CA",
    right: "#E8DCC1",
    bottom: "#F3EAD6",
    flap: "#E4D7B9",
    liner: "#FBF6EA",
    seal: "#A63A47",
    sealDeep: "#7E2330",
    sealInk: "#F6DDD0",
    art: "/themes/jardin-ivoire/scene.webp",
  },
  {
    id: "sage",
    label: "Sage",
    stage: "radial-gradient(120% 90% at 50% 20%, #EEF2EA 0%, #CCD8C8 100%)",
    floor: "rgba(48, 66, 50, 0.3)",
    hint: "#43584A",
    back: "#9FB09B",
    left: "#B6C5B1",
    right: "#B0C0AB",
    bottom: "#C2CFBD",
    flap: "#A9BAA4",
    liner: "#EEF2EA",
    seal: "#B08A4A",
    sealDeep: "#836430",
    sealInk: "#FFF3D2",
    art: "/themes/sage-and-shadow/scene.webp",
  },
  {
    id: "mawar",
    label: "Mawar",
    stage: "radial-gradient(120% 90% at 50% 20%, #F7EAE7 0%, #E2C3BF 100%)",
    floor: "rgba(110, 56, 62, 0.28)",
    hint: "#7A4A4F",
    back: "#C99F99",
    left: "#DDB8B3",
    right: "#D7B0AB",
    bottom: "#E5C6C2",
    flap: "#D1A8A2",
    liner: "#F8ECEA",
    seal: "#5E2D38",
    sealDeep: "#431C26",
    sealInk: "#F4D8D3",
    art: "/themes/serenade-lotus/scene.webp",
  },
  {
    id: "tinta",
    label: "Tinta",
    stage: "radial-gradient(120% 90% at 50% 20%, #34405C 0%, #131A2B 100%)",
    floor: "rgba(0, 0, 0, 0.5)",
    hint: "#C9D2E6",
    back: "#17203A",
    left: "#26324F",
    right: "#222D49",
    bottom: "#2D3A5A",
    flap: "#2A3656",
    liner: "#E9EDF5",
    seal: "#C9A45C",
    sealDeep: "#9A7A38",
    sealInk: "#3A2C10",
    art: "/themes/nocturne-royal/scene.webp",
  },
];

export interface EnvelopeShowcaseStageProps {
  brideName?: string;
  groomName?: string;
  slugPreview?: string;
  /** Bahasa teks di dalam amplop. Kosong = Indonesia. */
  lang?: "id" | "en" | "ms" | "ar";
}

const ENV_TEXT = {
  id: { date: "{tx.date}", close: "Tutup amplop", open: "Buka amplop", closeAria: "Tutup amplop undangan", openAria: "Buka amplop undangan", tap: "{tx.tap}", group: "Warna kertas amplop", finishes: ["Gading", "Sage", "Mawar", "Tinta"] },
  en: { date: "Sunday, 14 February 2027", close: "Close envelope", open: "Open envelope", closeAria: "Close the invitation envelope", openAria: "Open the invitation envelope", tap: "Tap the seal to open", group: "Envelope paper colour", finishes: ["Ivory", "Sage", "Rose", "Ink"] },
  ms: { date: "Ahad, 14 Februari 2027", close: "Tutup sampul", open: "Buka sampul", closeAria: "Tutup sampul jemputan", openAria: "Buka sampul jemputan", tap: "Ketik meterai untuk membuka", group: "Warna kertas sampul", finishes: ["Gading", "Hijau", "Mawar", "Dakwat"] },
  ar: { date: "الأحد، 14 فبراير 2027", close: "أغلق الظرف", open: "افتح الظرف", closeAria: "أغلق ظرف الدعوة", openAria: "افتح ظرف الدعوة", tap: "اضغط على الختم للفتح", group: "لون ورق الظرف", finishes: ["عاجي", "أخضر", "وردي", "حبري"] },
} as const;

const W = 80; // lebar amplop (cqw)
const H = 56; // tinggi amplop (cqw)
const FLAP = H * 0.55;
const ENV_TOP = 62;

function initial(name: string, fallback: string): string {
  return (name.trim()[0] || fallback).toUpperCase();
}

export function EnvelopeShowcaseStage({
  brideName = "Citra",
  groomName = "Dimas",
  lang = "id",
}: EnvelopeShowcaseStageProps) {
  const tx = ENV_TEXT[lang];
  const [finish, setFinish] = useState<PaperFinish>(FINISHES[0]!);
  const [isOpen, setIsOpen] = useState(false);
  const touched = useRef(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  // Satu momen utama: setelah tampil, amplop membuka sendiri sekali (langsung terbuka bila gerak dikurangi).
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setIsOpen(true);
      return;
    }
    const t = window.setTimeout(() => {
      if (!touched.current) setIsOpen(true);
    }, 1500);
    return () => window.clearTimeout(t);
  }, []);

  function toggle() {
    touched.current = true;
    setIsOpen((prev) => !prev);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      stageRef.current?.style.setProperty("--env-ry", `${(nx * 7).toFixed(2)}deg`);
      stageRef.current?.style.setProperty("--env-rx", `${(-ny * 5).toFixed(2)}deg`);
    });
  }

  function handlePointerLeave() {
    stageRef.current?.style.setProperty("--env-ry", "0deg");
    stageRef.current?.style.setProperty("--env-rx", "0deg");
  }

  const bride = brideName.trim() || "Citra";
  const groom = groomName.trim() || "Dimas";
  const totalLen = bride.length + groom.length;
  const nameSize = totalLen <= 12 ? 8.6 : totalLen <= 18 ? 7 : 5.6;

  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";

  const stageStyle: CSSProperties = {
    background: finish.stage,
    containerType: "inline-size",
    ["--env-rx" as string]: "0deg",
    ["--env-ry" as string]: "0deg",
  };

  return (
    <div className="space-y-3.5">
      <style>{`
        @keyframes vwlSealPulse { 0%,100% { transform: translate(-50%,-50%) scale(1); } 50% { transform: translate(-50%,-50%) scale(1.07); } }
        .vwl-seal-pulse { animation: vwlSealPulse 2.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .vwl-env * { transition-duration: 0.01ms !important; transition-delay: 0s !important; animation: none !important; }
        }
      `}</style>

      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="vwl-env relative w-full overflow-hidden rounded-modal border border-vowli-border select-none"
        style={{ ...stageStyle, aspectRatio: "1 / 1.22", transition: "background 500ms ease" }}
      >
        {/* Bayangan lantai di bawah amplop */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 rounded-[50%]"
          style={{
            width: `${W * 0.9}cqw`,
            height: "7cqw",
            top: `${ENV_TOP + H - 1}cqw`,
            transform: `translate(-50%, ${isOpen ? 0 : -27}cqw)`,
            background: `radial-gradient(closest-side, ${finish.floor}, transparent)`,
            filter: "blur(6px)",
            transition: `transform 900ms ${ease}`,
          }}
        />

        {/* Kelompok amplop + kartu (turun ke tengah saat tertutup) */}
        <div
          className="absolute inset-0"
          style={{
            perspective: "1500px",
            transform: `translateY(${isOpen ? 0 : -27}cqw)`,
            transition: `transform 900ms ${ease}`,
          }}
        >
          <div
            className="absolute"
            style={{
              left: `${(100 - W) / 2}cqw`,
              top: `${ENV_TOP}cqw`,
              width: `${W}cqw`,
              height: `${H}cqw`,
              transform: "rotateX(var(--env-rx)) rotateY(var(--env-ry))",
              transition: "transform 250ms ease-out",
            }}
          >
            {/* 1. Bagian belakang amplop */}
            <div className="absolute inset-0 rounded-[1.2cqw]" style={{ background: finish.back, boxShadow: "0 3cqw 6cqw rgba(0,0,0,0.18)" }} />

            {/* 2. Kartu undangan: dipotong seukuran amplop saat tertutup, bebas ke atas saat terbuka */}
            <div
              className="absolute inset-0"
              style={{
                zIndex: 2,
                clipPath: isOpen ? "inset(-200% -20% 0 -20%)" : "inset(0 0 0 0)",
                transition: `clip-path 0ms linear ${isOpen ? "0ms" : "850ms"}`,
              }}
            >
              <div
                className="absolute overflow-hidden"
                style={{
                  left: `${(W - 64) / 2}cqw`,
                  top: "4cqw",
                  width: "64cqw",
                  height: "64cqw",
                  borderRadius: "1.4cqw",
                  background: "#FFFDF9",
                  boxShadow: "0 1.2cqw 4cqw rgba(0,0,0,0.2)",
                  transform: `translateY(${isOpen ? -33 : -14}cqw)`,
                  transition: `transform 1000ms ${ease} ${isOpen ? "420ms" : "0ms"}`,
                  willChange: "transform",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={finish.art}
                  alt=""
                  aria-hidden="true"
                  className="absolute left-0 top-0 w-full object-cover"
                  style={{ height: "26cqw", objectPosition: "50% 38%" }}
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-x-0 text-center px-[4cqw]" style={{ top: "28.5cqw", color: "#1F2937" }}>
                  <div
                    className="font-editorial break-words"
                    style={{ fontSize: `${nameSize}cqw`, lineHeight: 1.05, fontWeight: 500, fontStyle: "italic" }}
                  >
                    {bride} <span className="font-script not-italic" style={{ color: finish.seal, fontSize: "1.18em" }}>&amp;</span> {groom}
                  </div>
                  <div className="font-editorial" style={{ fontSize: "3.3cqw", marginTop: "2.2cqw", letterSpacing: "0.04em", color: "#5B5148" }}>
                    Minggu, 14 Februari 2027
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Sisi depan amplop (kantong berlipat) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 100 70"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full"
              style={{ zIndex: 3 }}
            >
              <polygon points="0,0 50,38.5 0,70" fill={finish.left} />
              <polygon points="100,0 50,38.5 100,70" fill={finish.right} />
              <polygon points="0,70 50,38.5 100,70" fill={finish.bottom} />
              <g stroke="rgba(0,0,0,0.12)" strokeWidth="0.35" fill="none" vectorEffect="non-scaling-stroke">
                <polyline points="0,0 50,38.5 100,0" />
                <polyline points="0,70 50,38.5 100,70" />
              </g>
            </svg>

            {/* 4. Tutup amplop */}
            <div
              className="absolute left-0 top-0 w-full"
              style={{
                height: `${FLAP}cqw`,
                zIndex: isOpen ? 1 : 4,
                transformStyle: "preserve-3d",
                transformOrigin: "50% 0%",
                transform: `rotateX(${isOpen ? 180 : 0}deg)`,
                transition: `transform 760ms ${ease}, z-index 0ms linear ${isOpen ? "300ms" : "0ms"}`,
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  background: `linear-gradient(180deg, ${finish.flap}, ${finish.right})`,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  background: `linear-gradient(0deg, ${finish.liner}, ${finish.back}22)`,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateX(180deg)",
                }}
              />
            </div>

            {/* 5. Segel lilin berinisial mempelai */}
            <button
              type="button"
              onClick={toggle}
              aria-label={isOpen ? tx.closeAria : tx.openAria}
              aria-pressed={isOpen}
              className={`absolute rounded-full cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vowli-gold ${isOpen ? "" : "vwl-seal-pulse"}`}
              style={{
                zIndex: 5,
                left: "50%",
                top: `${FLAP}cqw`,
                width: "15cqw",
                height: "15cqw",
                transform: "translate(-50%, -50%)",
                background: `radial-gradient(circle at 34% 30%, ${finish.seal} 0%, ${finish.sealDeep} 100%)`,
                boxShadow: `inset 0 0 0 1.1cqw ${finish.sealDeep}, inset 0 0.5cqw 1cqw rgba(255,255,255,0.25), 0 1.2cqw 2.6cqw rgba(0,0,0,0.35)`,
                opacity: isOpen ? 0 : 1,
                pointerEvents: isOpen ? "none" : "auto",
                transition: `opacity ${isOpen ? "260ms" : "400ms"} ease ${isOpen ? "0ms" : "500ms"}`,
              }}
            >
              <span
                className="font-script"
                style={{ color: finish.sealInk, fontSize: "6.2cqw", lineHeight: 1, textShadow: "0 0.2cqw 0 rgba(0,0,0,0.25)" }}
              >
                {initial(bride, "C")}&amp;{initial(groom, "D")}
              </span>
            </button>
          </div>
        </div>

        {/* Petunjuk saat amplop tertutup */}
        <div
          aria-hidden={isOpen}
          className="absolute inset-x-0 text-center font-editorial"
          style={{
            top: "96cqw",
            fontSize: "4cqw",
            color: finish.hint,
            opacity: isOpen ? 0 : 1,
            transform: `translateY(${isOpen ? 2 : 0}cqw)`,
            transition: "opacity 300ms ease, transform 300ms ease",
            pointerEvents: "none",
          }}
        >
          Ketuk segel untuk membuka
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label={tx.group} className="inline-flex flex-wrap items-center gap-1 bg-white border border-vowli-line rounded-pill p-1">
          {FINISHES.map((preset, pi) => {
            const active = preset.id === finish.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setFinish(preset)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-pill text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  active ? "bg-vowli-ink text-white" : "text-vowli-muted hover:text-vowli-ink"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-black/20"
                  style={{ background: `linear-gradient(135deg, ${preset.left} 50%, ${preset.seal} 50%)` }}
                />
                <span>{tx.finishes[pi] ?? preset.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggle}
          className="h-10 px-5 rounded-pill bg-vowli-gold text-white text-xs font-bold hover:bg-[#a98649] transition-colors duration-150 cursor-pointer"
        >
          {isOpen ? tx.close : tx.open}
        </button>
      </div>
    </div>
  );
}
