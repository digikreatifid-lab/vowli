export interface ShowcaseFinishPreset {
  id: "peacock-champagne" | "coral-apricot" | "mulberry-rose" | "aegean-sand";
  label: string;
  stageBgCss: string;
  envelopeHex: string;
  flapHex: string;
  linerHex: string;
  sealHex: string;
  cardPaperHex: string;
  cardInkHex: string;
  cardAccentHex: string;
  badgeBgHex: string;
  badgeTextHex: string;
}

export const SHOWCASE_FINISHES: ReadonlyArray<ShowcaseFinishPreset> = [
  {
    id: "peacock-champagne",
    label: "Charcoal",
    stageBgCss: "linear-gradient(145deg, #EFE6D2 0%, #E2D2AE 100%)",
    envelopeHex: "#111827",
    flapHex: "#1F2937",
    linerHex: "#F3E7C9",
    sealHex: "#B8965A",
    cardPaperHex: "#FFFDF9",
    cardInkHex: "#111827",
    cardAccentHex: "#8A6D3B",
    badgeBgHex: "#111827",
    badgeTextHex: "#F3E7C9",
  },
  {
    id: "coral-apricot",
    label: "Royal",
    stageBgCss: "linear-gradient(145deg, #DCE5F0 0%, #C5D3E6 100%)",
    envelopeHex: "#1E3A5F",
    flapHex: "#294B78",
    linerHex: "#EEF3FA",
    sealHex: "#B8965A",
    cardPaperHex: "#FFFDF9",
    cardInkHex: "#111827",
    cardAccentHex: "#1E3A5F",
    badgeBgHex: "#1E3A5F",
    badgeTextHex: "#EEF3FA",
  },
  {
    id: "mulberry-rose",
    label: "Gading",
    stageBgCss: "linear-gradient(145deg, #F6F1E6 0%, #EADFC8 100%)",
    envelopeHex: "#EDE3CE",
    flapHex: "#E3D6BA",
    linerHex: "#FFFDF9",
    sealHex: "#B8965A",
    cardPaperHex: "#FFFFFF",
    cardInkHex: "#111827",
    cardAccentHex: "#8A6D3B",
    badgeBgHex: "#111827",
    badgeTextHex: "#FAF8F4",
  },
  {
    id: "aegean-sand",
    label: "Malam",
    stageBgCss: "linear-gradient(145deg, #2B3446 0%, #111827 100%)",
    envelopeHex: "#FAF8F4",
    flapHex: "#EFEAE0",
    linerHex: "#D9CFB8",
    sealHex: "#B8965A",
    cardPaperHex: "#FFFDF9",
    cardInkHex: "#111827",
    cardAccentHex: "#8A6D3B",
    badgeBgHex: "#FAF8F4",
    badgeTextHex: "#111827",
  },
];

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

export interface ThreeCapabilityCheck {
  canRenderWebGL3D: boolean;
  reason: "ok" | "reduced_motion" | "low_power_device" | "webgl_unavailable";
}

/**
 * Deteksi kapabilitas GPU/WebGL dan preferensi gerak pengguna sebelum memuat kanvas R3F.
 */
export function detectThreeShowcaseCapability(): ThreeCapabilityCheck {
  if (typeof window === "undefined") {
    return { canRenderWebGL3D: false, reason: "webgl_unavailable" };
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return { canRenderWebGL3D: false, reason: "reduced_motion" };
  }

  const nav = window.navigator as NavigatorWithMemory;
  const isCompactViewport = window.innerWidth < 768;
  if (
    (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 3) ||
    (isCompactViewport &&
      typeof nav.hardwareConcurrency === "number" &&
      nav.hardwareConcurrency <= 4)
  ) {
    return { canRenderWebGL3D: false, reason: "low_power_device" };
  }

  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ||
      testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: true });
    if (!gl) {
      return { canRenderWebGL3D: false, reason: "webgl_unavailable" };
    }
    return { canRenderWebGL3D: true, reason: "ok" };
  } catch {
    return { canRenderWebGL3D: false, reason: "webgl_unavailable" };
  }
}
