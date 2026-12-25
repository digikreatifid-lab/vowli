import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Jardin Ivoire — taman Prancis: gapura besi emas, tirai sifon gading, ranunculus
 * peach, kamelia putih, dan daun eucalyptus sage.
 *
 * Aset di public/themes/jardin-ivoire/ (6 slot standar + 4 slot opsional).
 */
export const JARDIN_IVOIRE_KIT: ThemeKit = {
  id: "jardin-ivoire",
  frame: "arch",
  coverStyle: "plaque",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("jardin-ivoire"),
    photoFrame: "/themes/jardin-ivoire/photo-frame.webp",
    atmChip: "/themes/jardin-ivoire/atm-chip.webp",
    giftIcon: "/themes/jardin-ivoire/gift-icon.svg",
    ampersand: "/themes/jardin-ivoire/ampersand.webp",
  },
  // Plakat bergerigi kosong di gambar cover (1536×2752).
  coverPlaque: { aspect: 1536 / 2752, left: 27.5, top: 28.5, width: 45, height: 43 },
  // Lubang oval cermin di gambar bingkai (1536×2752).
  photoFrameWindow: { aspect: 1536 / 2752, left: 32, top: 30, width: 36, height: 35 },
  closingFrame: { src: "/themes/jardin-ivoire/photo-frame.webp", aspect: 1536 / 2752, left: 32, top: 30, width: 36, height: 35, zoom: 1.7, cropTop: 20, frameBottom: 67 },
  palette: {
    heading: "#5E4D3B",
    text: "#5E4D3B",
    muted: "#76654F",
    accent: "#A27837",
    primary: "#647A6A",
    primaryLight: "#9EB3A3",
    primaryHover: "#56695B",
    bgPrimary: "#FBF6EED9",
    bgSecondary: "#F4EDE2E6",
    surface: "#FFFDF9",
    bandFrom: "#56695B",
    bandTo: "#647A6A",
    onBand: "#FFFFFF",
    borderDefault: "#CFA55B",
    borderSecondary: "#E6D6BF",
    borderAccent: "#B0843E",
    overlayFrom: "#3F332600",
    overlayTo: "#3F3326D9",
    buttonDefault: { bg: "#647A6A", hover: "#56695B", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#F2D79B", hover: "#E8C98A", text: "#5E4D3B", textHover: "#3F3326" },
    buttonGradient: {
      from: "#5F7868",
      to: "#9C7536",
      hoverFrom: "#56695B",
      hoverTo: "#8A672E",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
