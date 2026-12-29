import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Monochrome Atelier — tema minimalis: dinding taupe berbayang daun zaitun, plakat pil putih, mawar putih di kaca buram.
 * Warna dari theme-tokens.json pemilik.
 * Aset di public/themes/monochrome-atelier/ (6 slot standar + 4 slot opsional).
 */
export const MONOCHROME_ATELIER_KIT: ThemeKit = {
  id: "monochrome-atelier",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("monochrome-atelier"),
    photoFrame: "/themes/monochrome-atelier/photo-frame.webp",
    atmChip: "/themes/monochrome-atelier/atm-chip.webp",
    giftIcon: "/themes/monochrome-atelier/gift-icon.svg",
    ampersand: "/themes/monochrome-atelier/ampersand.webp",
  },
  // Cover bersih; teks ditaruh langsung di atas gambar.
  living: {
    coverTextTop: 47,
    flora: [],
    coverInk: { heading: "#F4F2EF", muted: "#D6D1CA", accent: "#E9E2D8" },
  },
  // Lubang foto pada gambar bingkai (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 24.74, top: 24.06, width: 50.39, height: 51.82, radius: "50% / 27.1%" },
  closingFrame: { src: "/themes/monochrome-atelier/photo-frame.webp", aspect: 768 / 1376, left: 24.74, top: 24.06, width: 50.39, height: 51.82, radius: "50% / 27.1%", zoom: 1.35, cropTop: 17, frameBottom: 77 },
  palette: {
    heading: "#262422",
    text: "#1E1D1C",
    muted: "#6B665E",
    accent: "#7A7369",
    primary: "#262422",
    primaryLight: "#8C857B",
    primaryHover: "#3A3633",
    bgPrimary: "#F4F2EFD9",
    bgSecondary: "#EAE7E2E6",
    surface: "#FBFAF8",
    bandFrom: "#3A3633",
    bandTo: "#262422",
    onBand: "#F4F2EF",
    borderDefault: "#B9B2A8",
    borderSecondary: "#D6D1CA",
    borderAccent: "#8C857B",
    overlayFrom: "#26242200",
    overlayTo: "#262422D9",
    buttonDefault: { bg: "#262422", hover: "#3A3633", text: "#F4F2EF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#D6D1CA", hover: "#C8C2BA", text: "#262422", textHover: "#1E1D1C" },
    buttonGradient: {
      from: "#3A3633",
      to: "#262422",
      hoverFrom: "#2B2927",
      hoverTo: "#1E1D1C",
      text: "#F4F2EF",
      textHover: "#FFFFFF",
    },
  },
};
