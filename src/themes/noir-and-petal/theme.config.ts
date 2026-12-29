import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Noir & Petal — tema minimalis: latar arang pekat, bingkai garis perak tipis, mawar peach di sudut.
 * Warna dari theme-tokens.json pemilik.
 * Aset di public/themes/noir-and-petal/ (6 slot standar + 4 slot opsional).
 */
export const NOIR_AND_PETAL_KIT: ThemeKit = {
  id: "noir-and-petal",
  frame: "arch",
  coverStyle: "open",
  tone: "dark",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("noir-and-petal"),
    photoFrame: "/themes/noir-and-petal/photo-frame.webp",
    atmChip: "/themes/noir-and-petal/atm-chip.webp",
    giftIcon: "/themes/noir-and-petal/gift-icon.svg",
    ampersand: "/themes/noir-and-petal/ampersand.webp",
  },
  effects: {
    petals: { colors: ['#F4EAE4', '#E8CFC2', '#FFFFFF'], count: 10 },
  },
  // Cover bersih; teks ditaruh langsung di atas gambar.
  living: {
    coverTextTop: 30,
    flora: [],
  },
  // Lubang foto pada gambar bingkai (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 19.27, top: 16.13, width: 61.33, height: 67.66, radius: "0.8% / 0.5%" },
  closingFrame: { src: "/themes/noir-and-petal/photo-frame.webp", aspect: 768 / 1376, left: 19.27, top: 16.13, width: 61.33, height: 67.66, radius: "0.8% / 0.5%", zoom: 1.12, cropTop: 9, frameBottom: 85.5 },
  palette: {
    heading: "#F4EAE4",
    text: "#F5F5F5",
    muted: "#C2B8B1",
    accent: "#E8CFC2",
    primary: "#E8CFC2",
    primaryLight: "#F4EAE4",
    primaryHover: "#D2B3A3",
    bgPrimary: "#1E1E1ED9",
    bgSecondary: "#2A2A2AE6",
    surface: "#262626",
    bandFrom: "#2A2523",
    bandTo: "#3B3330",
    onBand: "#F5F5F5",
    borderDefault: "#8F7F76",
    borderSecondary: "#3A3A3A",
    borderAccent: "#E8CFC2",
    overlayFrom: "#1E1E1E00",
    overlayTo: "#1E1E1ED9",
    buttonDefault: { bg: "#E8CFC2", hover: "#F4EAE4", text: "#1E1E1E", textHover: "#1E1E1E" },
    buttonSecondary: { bg: "#2E2E2E", hover: "#3A3A3A", text: "#F5F5F5", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#E8CFC2",
      to: "#D2B3A3",
      hoverFrom: "#F4EAE4",
      hoverTo: "#E8CFC2",
      text: "#1E1E1E",
      textHover: "#1E1E1E",
    },
  },
};
