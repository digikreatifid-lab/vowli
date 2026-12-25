import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Borealis Vow — tema gelap: aurora hijau-ungu di atas danau beku, gazebo kaca, lentera,
 * mawar putih & anggrek ungu, bingkai cermin emas-teal. Warna dari theme-tokens.json pemilik.
 * Punya efek aurora mengalun + bintang berkelip.
 */
export const BOREALIS_VOW_KIT: ThemeKit = {
  id: "borealis-vow",
  frame: "arch",
  coverStyle: "open",
  tone: "dark",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("borealis-vow"),
    photoFrame: "/themes/borealis-vow/photo-frame.webp",
    atmChip: "/themes/borealis-vow/atm-chip.webp",
    giftIcon: "/themes/borealis-vow/gift-icon.svg",
    ampersand: "/themes/borealis-vow/ampersand.webp",
  },
  effects: {
    aurora: { colors: ["#52E0B5", "#B17AF2", "#3FB8E0"] },
    stars: { color: "#E6F7FF", count: 30, shooting: 1 },
  },
  // Cover bersih (aurora + danau + gazebo); buket sudut jadi layer animasi.
  living: {
    coverTextTop: 33,
    coverSplit: true,
    flora: [
      {
        src: "/themes/borealis-vow/flora-tl.webp",
        stage: { left: -11.8, top: -4, width: 58, height: 32.8 },
        origin: "14% 14%",
        sway: "a",
      },
      {
        src: "/themes/borealis-vow/flora-br.webp",
        stage: { left: 54, top: 57, width: 58, height: 35.5 },
        origin: "86% 86%",
        sway: "b",
      },
    ],
  },
  // Plakat gelap di bawah aurora (768×1376): x 267–500, y 246–613.
  photoFrameWindow: { aspect: 768 / 1376, left: 35.8, top: 19, width: 28.3, height: 24.5, zoom: 1.6, focusY: 0.31 },
  closingFrame: { src: "/themes/borealis-vow/detail-frame.webp", mask: "/themes/borealis-vow/detail-mask.webp", aspect: 768 / 1376, left: 22.92, top: 23.84, width: 54.17, height: 52.25, zoom: 1.14, cropTop: 0, frameBottom: 88 },
  palette: {
    heading: "#EBD08A",
    text: "#F4F7FC",
    muted: "#B6C2DA",
    accent: "#7EEBC9",
    primary: "#52E0B5",
    primaryLight: "#9AF0D4",
    primaryHover: "#3CC79D",
    bgPrimary: "#0B132BD9",
    bgSecondary: "#111C3BE6",
    surface: "#16234A",
    bandFrom: "#13204A",
    bandTo: "#2B2466",
    onBand: "#F4F7FC",
    borderDefault: "#C9B27A",
    borderSecondary: "#2C3A66",
    borderAccent: "#B17AF2",
    overlayFrom: "#050A1A00",
    overlayTo: "#050A1AD9",
    buttonDefault: { bg: "#52E0B5", hover: "#3CC79D", text: "#0B132B", textHover: "#0B132B" },
    buttonSecondary: { bg: "#B17AF2", hover: "#9C62E0", text: "#0B132B", textHover: "#0B132B" },
    buttonGradient: {
      from: "#52E0B5",
      to: "#B17AF2",
      hoverFrom: "#3CC79D",
      hoverTo: "#9C62E0",
      text: "#0B132B",
      textHover: "#0B132B",
    },
  },
};
