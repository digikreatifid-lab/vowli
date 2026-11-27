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
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#0D2123] border border-white/15 rounded-full p-1.5">
          {SHOWCASE_FINISHES.map((preset) => {
            const active = preset.id === finish.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setFinish(preset)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#F7D969] text-[#142F32]"
                    : "text-white/85 hover:text-white"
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
          className="px-4 py-2 rounded-full bg-[#FF8B6A] text-[#142F32] text-xs font-extrabold hover:bg-[#FFA085] transition cursor-pointer"
        >
          {isOpen ? "Tutup Segel" : "Buka Amplop 3D"}
        </button>
      </div>
    </div>
  );
}
