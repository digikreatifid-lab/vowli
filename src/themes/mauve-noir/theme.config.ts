import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Mauve Noir — tema minimalis: sampul sakura buram bernuansa arang, kartu putih lengkung sudut di latar dusty-rose.
 * Warna dari theme-tokens.json pemilik.
 * Aset di public/themes/mauve-noir/ (6 slot standar + 4 slot opsional).
 */
export const MAUVE_NOIR_KIT: ThemeKit = {
  id: "mauve-noir",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("mauve-noir"),
    photoFrame: "/themes/mauve-noir/photo-frame.webp",
    atmChip: "/themes/mauve-noir/atm-chip.webp",
    giftIcon: "/themes/mauve-noir/gift-icon.svg",
    ampersand: "/themes/mauve-noir/ampersand.webp",
  },
  // Cover bersih; teks ditaruh langsung di atas gambar.
  living: {
    coverTextTop: 36,
    flora: [],
    coverInk: { heading: "#F5ECEB", muted: "#E6D3D0", accent: "#EBC9C4" },
  },
  // Lubang foto pada gambar bingkai (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 20.83, top: 26.09, width: 58.33, height: 47.75, radius: "2.5% 36.6% 2% 2.2% / 2.1% 25.4% 2% 2.1%" },
  closingFrame: { src: "/themes/mauve-noir/photo-frame.webp", aspect: 768 / 1376, left: 20.83, top: 26.09, width: 58.33, height: 47.75, radius: "2.5% 36.6% 2% 2.2% / 2.1% 25.4% 2% 2.1%", zoom: 1.18, cropTop: 17, frameBottom: 76 },
  palette: {
    heading: "#2A2829",
    text: "#1F1D1E",
    muted: "#6A5755",
    accent: "#9A6E6A",
    primary: "#2A2829",
    primaryLight: "#C49A96",
    primaryHover: "#4A3C3B",
    bgPrimary: "#F5ECEBD9",
    bgSecondary: "#EADCDAE6",
    surface: "#FBF5F4",
    bandFrom: "#4A3C3B",
    bandTo: "#2A2829",
    onBand: "#F5ECEB",
    borderDefault: "#C49A96",
    borderSecondary: "#E3CFCC",
    borderAccent: "#9A6E6A",
    overlayFrom: "#2A282900",
    overlayTo: "#2A2829D9",
    buttonDefault: { bg: "#2A2829", hover: "#4A3C3B", text: "#F5ECEB", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#C49A96", hover: "#B58782", text: "#2A2829", textHover: "#1F1D1E" },
    buttonGradient: {
      from: "#4A3C3B",
      to: "#2A2829",
      hoverFrom: "#3A2D2C",
      hoverTo: "#1F1D1E",
      text: "#F5ECEB",
      textHover: "#FFFFFF",
    },
  },
};
