import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Sage & Shadow — tema minimalis: dinding hijau sage dengan bayangan daun, kartu kubah putih.
 * Warna dari theme-tokens.json pemilik.
 * Aset di public/themes/sage-and-shadow/ (6 slot standar + 4 slot opsional).
 */
export const SAGE_AND_SHADOW_KIT: ThemeKit = {
  id: "sage-and-shadow",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("sage-and-shadow"),
    photoFrame: "/themes/sage-and-shadow/photo-frame.webp",
    atmChip: "/themes/sage-and-shadow/atm-chip.webp",
    giftIcon: "/themes/sage-and-shadow/gift-icon.svg",
    ampersand: "/themes/sage-and-shadow/ampersand.webp",
  },
  // Cover bersih; teks ditaruh langsung di atas gambar.
  living: {
    coverTextTop: 34,
    flora: [],
    coverInk: { heading: "#F6F7F4", muted: "#E3EAE0", accent: "#F0F3EC" },
  },
  // Lubang foto pada gambar bingkai (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 21.09, top: 24.42, width: 56.9, height: 50.65, radius: "0 22.4% 0 22.4% / 0 14.8% 0 13.8%" },
  closingFrame: { src: "/themes/sage-and-shadow/photo-frame.webp", aspect: 768 / 1376, left: 21.09, top: 24.42, width: 56.9, height: 50.65, radius: "0 22.4% 0 22.4% / 0 14.8% 0 13.8%", zoom: 1.15, cropTop: 15, frameBottom: 81.5 },
  palette: {
    heading: "#3A403A",
    text: "#2F342F",
    muted: "#5F695E",
    accent: "#5E6E5D",
    primary: "#6B7A6A",
    primaryLight: "#A8B6A6",
    primaryHover: "#4F5D4E",
    bgPrimary: "#F6F7F4D9",
    bgSecondary: "#E9EEE6E6",
    surface: "#FCFDFB",
    bandFrom: "#5B6A5A",
    bandTo: "#3A403A",
    onBand: "#F6F7F4",
    borderDefault: "#B8C4B5",
    borderSecondary: "#DCE3D9",
    borderAccent: "#6B7A6A",
    overlayFrom: "#3A403A00",
    overlayTo: "#3A403AD9",
    buttonDefault: { bg: "#4F5D4E", hover: "#3A403A", text: "#F6F7F4", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#DCE3D9", hover: "#CBD5C7", text: "#3A403A", textHover: "#2F342F" },
    buttonGradient: {
      from: "#5B6A5A",
      to: "#3A403A",
      hoverFrom: "#4F5D4E",
      hoverTo: "#2F342F",
      text: "#F6F7F4",
      textHover: "#FFFFFF",
    },
  },
};
