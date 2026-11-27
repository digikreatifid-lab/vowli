"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  detectThreeShowcaseCapability,
  SHOWCASE_FINISHES,
  type ShowcaseFinishPreset,
} from "@/components/landing/deviceCapability";
import { EnvelopeStaticPoster } from "@/components/landing/EnvelopeStaticPoster";

const DynamicEnvelopeShowcaseCanvas = dynamic(
  () =>
    import("@/components/landing/EnvelopeShowcaseCanvas").then(
      (mod) => mod.EnvelopeShowcaseCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <EnvelopeStaticPoster fallbackLabel="Menyiapkan panggung 3D..." />
    ),
  },
);

export interface EnvelopeShowcaseStageProps {
  brideName?: string;
  groomName?: string;
  slugPreview?: string;
}

export function EnvelopeShowcaseStage({
  brideName = "Citra",
  groomName = "Dimas",
  slugPreview = "citra-dimas",
}: EnvelopeShowcaseStageProps) {
  const [finish, setFinish] = useState<ShowcaseFinishPreset>(SHOWCASE_FINISHES[0]!);
  const [isOpen, setIsOpen] = useState(true);
  const [capability, setCapability] = useState<{
    checked: boolean;
    canRenderWebGL3D: boolean;
  }>({ checked: false, canRenderWebGL3D: false });

  useEffect(() => {
    const result = detectThreeShowcaseCapability();
    setCapability({
      checked: true,
      canRenderWebGL3D: result.canRenderWebGL3D,
    });
  }, []);

  return (
    <div className="space-y-3.5">
      {!capability.checked || !capability.canRenderWebGL3D ? (
        <EnvelopeStaticPoster
          finish={finish}
          opened={isOpen}
          onToggleOpen={() => setIsOpen((prev) => !prev)}
          brideName={brideName}
          groomName={groomName}
          slugPreview={slugPreview}
          fallbackLabel={
            capability.checked ? "Pratinjau Studio" : "Menyiapkan pratinjau..."
          }
        />
      ) : (
        <DynamicEnvelopeShowcaseCanvas
          finish={finish}
          isOpen={isOpen}
          onToggleOpen={() => setIsOpen((prev) => !prev)}
          brideName={brideName}
          groomName={groomName}
          slugPreview={slugPreview}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 bg-white border border-vowli-line rounded-pill p-1">
          {SHOWCASE_FINISHES.map((preset) => {
            const active = preset.id === finish.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setFinish(preset)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-pill text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  active
                    ? "bg-vowli-ink text-white"
                    : "text-vowli-muted hover:text-vowli-ink"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-black/20"
                  style={{ background: preset.stageBgCss }}
                />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="h-10 px-5 rounded-pill bg-vowli-gold text-white text-xs font-bold hover:bg-[#a98649] transition-colors duration-150 cursor-pointer"
        >
          {isOpen ? "Tutup amplop" : "Buka amplop 3D"}
        </button>
      </div>
    </div>
  );
}
