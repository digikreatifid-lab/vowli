import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Siger Tapis Kencana — adat Lampung: gapura kayu cokelat bermotif tapis emas, mahkota siger
 * emas, lentera gantung, krisan emas, mawar krem dan melati.
 * Warna dari theme-tokens.json pemilik. Punya efek kelopak krisan-melati melayang dan kilau emas.
 *
 * Aset di public/themes/siger-tapis/ (6 slot standar + 4 slot opsional).
 */
export const SIGER_TAPIS_KIT: ThemeKit = {
  id: "siger-tapis",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("siger-tapis"),
    photoFrame: "/themes/siger-tapis/photo-frame.webp",
    atmChip: "/themes/siger-tapis/atm-chip.webp",
    photoMask: "/themes/siger-tapis/photo-mask.webp",
    giftIcon: "/themes/siger-tapis/gift-icon.svg",
    ampersand: "/themes/siger-tapis/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#F4E3C0", "#E0AC3A"], count: 12 },
    motes: { color: "#E0AC3A", count: 16 },
  },
  // Cover = gapura tapis bersih (768×1376): ruang krem di bawah siger dipakai untuk teks sampul.
  living: {
    coverTextTop: 30,
    flora: [],
  },
  // Bingkai kayu-emas di tengah gapura (768×1376): ruang krem x ±212–556, y ±399–956.
  photoFrameWindow: { aspect: 768 / 1376, left: 28.6, top: 30.2, width: 42.4, height: 38.4, shape: { left: 25.78, top: 27.33, width: 47.92, height: 44.11 }, zoom: 1.4, focusY: 0.5, radius: "36% / 20%" },
  closingFrame: { src: "/themes/siger-tapis/detail-frame.webp", mask: "/themes/siger-tapis/detail-mask.webp", aspect: 768 / 1376, left: 25.13, top: 25.22, width: 49.74, height: 53.05, zoom: 1.14, cropTop: 0, frameBottom: 90.5 },
  palette: {
    heading: "#8E3E24",
    text: "#261811",
    muted: "#665247",
    accent: "#9A7424",
    primary: "#8E3E24",
    primaryLight: "#C27E62",
    primaryHover: "#6F2F1A",
    bgPrimary: "#FAF4E8D9",
    bgSecondary: "#F2E8D6E6",
    surface: "#FFFBF2",
    bandFrom: "#4A2B1D",
    bandTo: "#6F2F1A",
    onBand: "#FAF4E8",
    borderDefault: "#E0AC3A",
    borderSecondary: "#EBDDC4",
    borderAccent: "#8E3E24",
    overlayFrom: "#26181100",
    overlayTo: "#261811D9",
    buttonDefault: { bg: "#4A2B1D", hover: "#331D13", text: "#FAF4E8", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#8E3E24", hover: "#6F2F1A", text: "#FAF4E8", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#4A2B1D",
      to: "#8E3E24",
      hoverFrom: "#331D13",
      hoverTo: "#6F2F1A",
      text: "#FAF4E8",
      textHover: "#FFFFFF",
    },
  },
};
