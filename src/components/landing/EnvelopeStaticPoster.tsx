import type { ShowcaseFinishPreset } from "@/components/landing/deviceCapability";
import { SHOWCASE_FINISHES } from "@/components/landing/deviceCapability";

interface EnvelopeStaticPosterProps {
  finish?: ShowcaseFinishPreset;
  opened?: boolean;
  fallbackLabel?: string;
  onToggleOpen?: () => void;
  brideName?: string;
  groomName?: string;
  slugPreview?: string;
}

export function EnvelopeStaticPoster({
  finish = SHOWCASE_FINISHES[0]!,
  opened = true,
  fallbackLabel,
  onToggleOpen,
  brideName = "Citra",
  groomName = "Dimas",
  slugPreview = "citra-dimas",
}: EnvelopeStaticPosterProps) {
  const bInit = (brideName.trim()[0] || "C").toUpperCase();
  const gInit = (groomName.trim()[0] || "D").toUpperCase();

  return (
    <div
      className="relative w-full h-[430px] sm:h-[490px] rounded-[2.5rem] overflow-hidden flex flex-col items-center justify-center p-6 select-none shadow-[0_28px_70px_-20px_rgba(0,0,0,0.38)]"
      style={{ background: finish.stageBgCss }}
    >
      <div className="relative w-68 sm:w-76 h-80 flex items-center justify-center">
        <div
          className="absolute w-54 sm:w-60 rounded-3xl shadow-xl px-5 py-6 text-center transition-transform duration-500"
          style={{
            backgroundColor: finish.cardPaperHex,
            color: finish.cardInkHex,
            transform: opened ? "translateY(-46px)" : "translateY(14px)",
          }}
        >
          <span
            className="inline-block px-3 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wider"
            style={{ backgroundColor: finish.badgeBgHex, color: finish.badgeTextHex }}
          >
            The Wedding Of
          </span>
          <div className="font-editorial text-3xl font-bold mt-2.5 tracking-tight">
            {brideName.trim() || "Citra"} &amp; {groomName.trim() || "Dimas"}
          </div>
          <div className="text-[10px] font-bold tracking-wider uppercase opacity-75 mt-2">
            14 Februari 2027
          </div>
          <div
            className="mt-3 inline-block px-3.5 py-1 rounded-full font-mono-tabular text-[10px] font-bold"
            style={{ backgroundColor: finish.cardInkHex, color: finish.cardPaperHex }}
          >
            vowli.art/{slugPreview}
          </div>
        </div>

        <div
          className="absolute bottom-2 w-64 sm:w-72 h-40 rounded-b-3xl rounded-t-xl shadow-2xl flex items-center justify-center"
          style={{ backgroundColor: finish.envelopeHex }}
        >
          <button
            type="button"
            onClick={onToggleOpen}
            aria-label={opened ? "Tutup amplop pratinjau" : "Buka amplop pratinjau"}
            className="w-12 h-12 rounded-full shadow-lg border-2 border-white/60 flex items-center justify-center text-xs font-extrabold text-[#1E2330] cursor-pointer transition-transform hover:scale-105"
            style={{ backgroundColor: finish.sealHex }}
          >
            {bInit}&amp;{gInit}
          </button>
        </div>
      </div>

      {fallbackLabel && (
        <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs font-bold text-[#1E2330]">
          <span>{fallbackLabel}</span>
          {onToggleOpen && (
            <button
              type="button"
              onClick={onToggleOpen}
              className="underline cursor-pointer"
            >
              {opened ? "Tutup Amplop" : "Tarik Kartu"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
