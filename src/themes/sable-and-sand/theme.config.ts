import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Sable & Sand — tema minimalis: dinding plester pasir, bayangan daun zaitun, kartu cokelat tua.
 * Warna dari theme-tokens.json pemilik.
 * Aset di public/themes/sable-and-sand/ (6 slot standar + 4 slot opsional).
 */
export const SABLE_AND_SAND_KIT: ThemeKit = {
  id: "sable-and-sand",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("sable-and-sand"),
    photoFrame: "/themes/sable-and-sand/photo-frame.webp",
    atmChip: "/themes/sable-and-sand/atm-chip.webp",
    giftIcon: "/themes/sable-and-sand/gift-icon.svg",
    ampersand: "/themes/sable-and-sand/ampersand.webp",
  },
  // Cover bersih; teks ditaruh langsung di atas gambar.
  living: {
    coverTextTop: 52,
    flora: [],
    coverInk: { heading: "#F2EAE0", muted: "#E4D8C6", accent: "#EBD9B8" },
  },
  // Lubang foto pada gambar bingkai (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 19.66, top: 17.37, width: 60.68, height: 64.83, radius: "6.9% / 3.5%" },
  closingFrame: { src: "/themes/sable-and-sand/photo-frame.webp", aspect: 768 / 1376, left: 19.66, top: 17.37, width: 60.68, height: 64.83, radius: "6.9% / 3.5%", zoom: 1.1, cropTop: 8, frameBottom: 88 },
  palette: {
    heading: "#4A423A",
    text: "#2C2621",
    muted: "#6F6458",
    accent: "#595B4E",
    primary: "#4A423A",
    primaryLight: "#9A8D7F",
    primaryHover: "#2C2621",
    bgPrimary: "#F2EAE0D9",
    bgSecondary: "#E8DDCEE6",
    surface: "#FAF5EC",
    bandFrom: "#4A423A",
    bandTo: "#595B4E",
    onBand: "#F2EAE0",
    borderDefault: "#B8A998",
    borderSecondary: "#DCCFBE",
    borderAccent: "#595B4E",
    overlayFrom: "#2C262100",
    overlayTo: "#2C2621D9",
    buttonDefault: { bg: "#4A423A", hover: "#2C2621", text: "#F2EAE0", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#9A8D7F", hover: "#867A6C", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#4A423A",
      to: "#595B4E",
      hoverFrom: "#2C2621",
      hoverTo: "#3F4036",
      text: "#F2EAE0",
      textHover: "#FFFFFF",
    },
  },
};
