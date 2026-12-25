import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Slate & Silver — tema minimalis: dinding slate, bayangan daun palem, kartu putih lengkung seperempat busur.
 * Warna dari theme-tokens.json pemilik.
 * Aset di public/themes/slate-and-silver/ (6 slot standar + 4 slot opsional).
 */
export const SLATE_AND_SILVER_KIT: ThemeKit = {
  id: "slate-and-silver",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("slate-and-silver"),
    photoFrame: "/themes/slate-and-silver/photo-frame.webp",
    atmChip: "/themes/slate-and-silver/atm-chip.webp",
    giftIcon: "/themes/slate-and-silver/gift-icon.svg",
    ampersand: "/themes/slate-and-silver/ampersand.webp",
  },
  // Cover bersih; teks ditaruh langsung di atas gambar.
  living: {
    coverTextTop: 40,
    flora: [],
    coverInk: { heading: "#F2F2F2", muted: "#D4D6D8", accent: "#E8EAEC" },
  },
  // Lubang foto pada gambar bingkai (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 22.14, top: 26.67, width: 55.73, height: 46.0, radius: "0 51.4% 0 0 / 0 36% 0 0" },
  closingFrame: { src: "/themes/slate-and-silver/photo-frame.webp", aspect: 768 / 1376, left: 22.14, top: 26.67, width: 55.73, height: 46.0, radius: "0 51.4% 0 0 / 0 36% 0 0", zoom: 1.15, cropTop: 18, frameBottom: 78.5 },
  palette: {
    heading: "#343638",
    text: "#2B2D2F",
    muted: "#63676C",
    accent: "#6A6F75",
    primary: "#343638",
    primaryLight: "#7A7F85",
    primaryHover: "#4A4D50",
    bgPrimary: "#F2F2F2D9",
    bgSecondary: "#E6E7E8E6",
    surface: "#FAFAFA",
    bandFrom: "#4A4D50",
    bandTo: "#343638",
    onBand: "#F2F2F2",
    borderDefault: "#A9ACB0",
    borderSecondary: "#DCDDDF",
    borderAccent: "#7A7F85",
    overlayFrom: "#34363800",
    overlayTo: "#343638D9",
    buttonDefault: { bg: "#343638", hover: "#4A4D50", text: "#F2F2F2", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#DCDDDF", hover: "#CDCFD1", text: "#343638", textHover: "#2B2D2F" },
    buttonGradient: {
      from: "#4A4D50",
      to: "#343638",
      hoverFrom: "#3C3E41",
      hoverTo: "#2B2D2F",
      text: "#F2F2F2",
      textHover: "#FFFFFF",
    },
  },
};
