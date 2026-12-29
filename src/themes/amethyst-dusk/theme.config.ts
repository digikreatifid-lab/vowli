import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Amethyst Dusk — taman senja ungu dengan wisteria, lentera terbang, jembatan batu,
 * gazebo, mawar mauve, dan bingkai cermin ungu-emas. Warna dari theme-tokens.json pemilik.
 * Punya efek lentera terbang + kunang-kunang (effects.lanterns).
 */
export const AMETHYST_DUSK_KIT: ThemeKit = {
  id: "amethyst-dusk",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("amethyst-dusk"),
    photoFrame: "/themes/amethyst-dusk/photo-frame.webp",
    atmChip: "/themes/amethyst-dusk/atm-chip.webp",
    giftIcon: "/themes/amethyst-dusk/gift-icon.svg",
    ampersand: "/themes/amethyst-dusk/ampersand.webp",
  },
  effects: {
    lanterns: { glow: "#F0B85A", count: 14, fireflies: 16 },
  },
  // Cover bersih (wisteria, lampion, jembatan); buket sudut jadi layer animasi.
  living: {
    coverTextTop: 30,
    coverSplit: true,
    flora: [
      {
        src: "/themes/amethyst-dusk/flora-tl.webp",
        stage: { left: -12, top: -5, width: 53.3, height: 32.8 },
        origin: "10% 10%",
        sway: "a",
        hero: { left: "-6%", top: "0", width: "36%" },
      },
      {
        src: "/themes/amethyst-dusk/flora-br.webp",
        stage: { left: 58.7, top: 61.4, width: 53.3, height: 31.2 },
        origin: "90% 85%",
        sway: "b",
      },
    ],
  },
  // Plakat kosong melengkung di langit senja (768×1376): x 264–503, y 222–696.
  photoFrameWindow: { aspect: 768 / 1376, left: 35.5, top: 18, width: 29, height: 31, zoom: 1.6, focusY: 0.33 },
  closingFrame: { src: "/themes/amethyst-dusk/detail-frame.webp", mask: "/themes/amethyst-dusk/detail-mask.webp", aspect: 768 / 1376, left: 22.53, top: 22.82, width: 55.08, height: 54.0, zoom: 1.13, cropTop: 0, frameBottom: 87 },
  palette: {
    heading: "#4A2F6B",
    text: "#2C1E3E",
    muted: "#5E4E70",
    accent: "#6B4A93",
    primary: "#6B4A93",
    primaryLight: "#B79BD6",
    primaryHover: "#583A7E",
    bgPrimary: "#F6F1FAD9",
    bgSecondary: "#EDE4F5E6",
    surface: "#FFFFFF",
    bandFrom: "#3E2A5C",
    bandTo: "#6B4A93",
    onBand: "#FFFFFF",
    borderDefault: "#B79BD6",
    borderSecondary: "#E4D9EE",
    borderAccent: "#D98CB3",
    overlayFrom: "#1E143000",
    overlayTo: "#1E1430D9",
    buttonDefault: { bg: "#6B4A93", hover: "#583A7E", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#E8BFD4", hover: "#DDA9C3", text: "#2C1E3E", textHover: "#2C1E3E" },
    buttonGradient: {
      from: "#6B4A93",
      to: "#B0567F",
      hoverFrom: "#583A7E",
      hoverTo: "#97476B",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
