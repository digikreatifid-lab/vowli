import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Blue Moon — tema gelap: bulan purnama biru di atas danau, tirai bunga biru menjuntai,
 * kupu-kupu bercahaya, mawar & hydrangea biru, bingkai cermin perak-biru.
 * Warna dari theme-tokens.json pemilik. Punya efek kupu-kupu bercahaya + bintang berkelip.
 */
export const BLUE_MOON_KIT: ThemeKit = {
  id: "blue-moon",
  frame: "arch",
  coverStyle: "plaque",
  tone: "dark",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("blue-moon"),
    photoFrame: "/themes/blue-moon/photo-frame.webp",
    atmChip: "/themes/blue-moon/atm-chip.webp",
    giftIcon: "/themes/blue-moon/gift-icon.svg",
    ampersand: "/themes/blue-moon/ampersand.webp",
  },
  effects: {
    butterflies: { color: "#7CE6FF", count: 6 },
    stars: { color: "#E8F7FF", count: 28, shooting: 1 },
  },
  // Lubang oval cermin perak di gambar cover (768×1376): x 189–578, y 365–1017.
  coverPlaque: { aspect: 768 / 1376, left: 28, top: 30, width: 44, height: 40 },
  // Bingkai bercahaya di atas danau (768×1376): x 260–507, y 445–862.
  photoFrameWindow: { aspect: 768 / 1376, left: 35, top: 33.5, width: 30, height: 28, zoom: 1.6, focusY: 0.47 },
  palette: {
    heading: "#CFEFFF",
    text: "#F4FAFF",
    muted: "#A9BFE0",
    accent: "#7CE6FF",
    primary: "#1E60D5",
    primaryLight: "#7CE6FF",
    primaryHover: "#174DB0",
    bgPrimary: "#071436D9",
    bgSecondary: "#0B1C48E6",
    surface: "#0F2456",
    bandFrom: "#0B1C48",
    bandTo: "#1E3F8F",
    onBand: "#F4FAFF",
    borderDefault: "#8FB8F0",
    borderSecondary: "#1F3A75",
    borderAccent: "#7CE6FF",
    overlayFrom: "#030A1E00",
    overlayTo: "#030A1ED9",
    buttonDefault: { bg: "#1E60D5", hover: "#174DB0", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#7CE6FF", hover: "#5AD6F5", text: "#071436", textHover: "#071436" },
    buttonGradient: {
      from: "#1E60D5",
      to: "#1A7FB0",
      hoverFrom: "#174DB0",
      hoverTo: "#156A93",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
