import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Nocturne Royal — tema gelap: balkon pualam di bawah bulan sabit dan rasi bintang,
 * lentera emas, danau malam, mawar putih & burgundy, bingkai cermin emas di langit biru tua.
 * Warna dari theme-tokens.json pemilik (mode gelap). Punya efek bintang berkelip + bintang jatuh.
 */
export const NOCTURNE_ROYAL_KIT: ThemeKit = {
  id: "nocturne-royal",
  frame: "arch",
  coverStyle: "open",
  tone: "dark",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("nocturne-royal"),
    photoFrame: "/themes/nocturne-royal/photo-frame.webp",
    atmChip: "/themes/nocturne-royal/atm-chip.webp",
    giftIcon: "/themes/nocturne-royal/gift-icon.svg",
    ampersand: "/themes/nocturne-royal/ampersand.webp",
  },
  effects: {
    stars: { color: "#F6E7BE", count: 40, shooting: 2 },
  },
  // Cover bersih (lengkung batu + danau); buket sudut jadi layer animasi.
  living: {
    coverTextTop: 28,
    coverSplit: true,
    flora: [
      {
        src: "/themes/nocturne-royal/flora-tr.webp",
        stage: { left: 62, top: -5, width: 50, height: 30.6 },
        origin: "88% 12%",
        sway: "a",
        hero: { right: "-6%", top: "0", width: "38%" },
      },
      {
        src: "/themes/nocturne-royal/flora-bl.webp",
        stage: { left: -13, top: 57, width: 53.5, height: 33.7 },
        origin: "12% 88%",
        sway: "b",
      },
    ],
  },
  // Plakat gelap di langit malam antara pilar (768×1376): x 266–501, y 392–753.
  photoFrameWindow: { aspect: 768 / 1376, left: 35.5, top: 29.5, width: 29, height: 24.5, zoom: 1.6, focusY: 0.42 },
  closingFrame: { src: "/themes/nocturne-royal/detail-frame.webp", mask: "/themes/nocturne-royal/detail-mask.webp", aspect: 768 / 1376, left: 22.92, top: 21.15, width: 55.99, height: 57.56, zoom: 1.11, cropTop: 0, frameBottom: 89 },
  palette: {
    heading: "#E8C170",
    text: "#F6F2E9",
    muted: "#BAC5DC",
    accent: "#E8C170",
    primary: "#E8C170",
    primaryLight: "#F3D99B",
    primaryHover: "#D4A94E",
    bgPrimary: "#0F172ED9",
    bgSecondary: "#16213FE6",
    surface: "#1A2747",
    bandFrom: "#1E2E5C",
    bandTo: "#2A3F78",
    onBand: "#F6F2E9",
    borderDefault: "#C9A35A",
    borderSecondary: "#33446E",
    borderAccent: "#9FB8E3",
    overlayFrom: "#070B1800",
    overlayTo: "#070B18D9",
    buttonDefault: { bg: "#E8C170", hover: "#D4A94E", text: "#0F172E", textHover: "#0F172E" },
    buttonSecondary: { bg: "#9FB8E3", hover: "#8AA6D8", text: "#0F172E", textHover: "#0F172E" },
    buttonGradient: {
      from: "#E8C170",
      to: "#C99A4A",
      hoverFrom: "#D4A94E",
      hoverTo: "#B8873A",
      text: "#0F172E",
      textHover: "#0F172E",
    },
  },
};
