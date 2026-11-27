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
    label: "Champagne & Cypress",
    stageBgCss: "linear-gradient(145deg, #F7D969 0%, #F2CA52 100%)",
    envelopeHex: "#142F32",
    flapHex: "#1C3F43",
    linerHex: "#FCE89C",
    sealHex: "#FF8B6A",
    cardPaperHex: "#FFFDF9",
    cardInkHex: "#142F32",
    cardAccentHex: "#B56A3B",
    badgeBgHex: "#142F32",
    badgeTextHex: "#F7D969",
  },
  {
    id: "coral-apricot",
    label: "Terracotta & Peach",
    stageBgCss: "linear-gradient(145deg, #FFD2BE 0%, #FBB89D 100%)",
    envelopeHex: "#8C3328",
    flapHex: "#A43E31",
    linerHex: "#FFF0E8",
    sealHex: "#F7D969",
    cardPaperHex: "#FFFDFB",
    cardInkHex: "#381612",
    cardAccentHex: "#A43E31",
    badgeBgHex: "#8C3328",
    badgeTextHex: "#FFF0E8",
  },
  {
    id: "mulberry-rose",
    label: "Mulberry & Blush",
    stageBgCss: "linear-gradient(145deg, #FAD4DC 0%, #F3B8C6 100%)",
    envelopeHex: "#3D1A26",
    flapHex: "#522334",
    linerHex: "#FDECEF",
    sealHex: "#F7D969",
    cardPaperHex: "#FFFFFF",
    cardInkHex: "#2E121C",
    cardAccentHex: "#7E324D",
    badgeBgHex: "#3D1A26",
    badgeTextHex: "#FAD4DC",
  },
  {
    id: "aegean-sand",
    label: "Aegean & Porcelain",
    stageBgCss: "linear-gradient(145deg, #C7E3EC 0%, #A6D0DF 100%)",
    envelopeHex: "#1F4E5F",
    flapHex: "#296378",
    linerHex: "#EFF8FB",
    sealHex: "#FF8B6A",
    cardPaperHex: "#FFFFFF",
    cardInkHex: "#12313D",
    cardAccentHex: "#1F4E5F",
    badgeBgHex: "#12313D",
    badgeTextHex: "#EFF8FB",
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
