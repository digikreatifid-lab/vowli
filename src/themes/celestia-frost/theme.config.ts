import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Celestia Frost — taman kristal es bersalju dengan lengkungan kaca, mawar putih,
 * hydrangea biru-pink, dan bingkai cermin perak. Warna dari theme-tokens.json pemilik.
 * Punya efek hujan salju (effects.snow).
 */
export const CELESTIA_FROST_KIT: ThemeKit = {
  id: "celestia-frost",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("celestia-frost"),
    photoFrame: "/themes/celestia-frost/photo-frame.webp",
    atmChip: "/themes/celestia-frost/atm-chip.webp",
    giftIcon: "/themes/celestia-frost/gift-icon.svg",
    ampersand: "/themes/celestia-frost/ampersand.webp",
  },
  effects: {
    snow: {
      tile: "/themes/celestia-frost/snow-tile.webp",
      still: "/themes/celestia-frost/snow-overlay.webp",
    },
  },
  // Cover bersih (lorong kaca berhias bunga); buket sudut jadi layer animasi.
  living: {
    coverTextTop: 33,
    coverSplit: true,
    flora: [
      {
        src: "/themes/celestia-frost/flora-tl.webp",
        stage: { left: -12, top: -4, width: 55, height: 32.4 },
        origin: "18% 15%",
        sway: "a",
        hero: { left: "-6%", top: "0", width: "36%" },
      },
      {
        src: "/themes/celestia-frost/flora-br.webp",
        stage: { left: 56, top: 60.5, width: 56, height: 32.2 },
        origin: "82% 85%",
        sway: "b",
      },
    ],
  },
  // Plakat kosong di tengah lengkungan kaca (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 37.8, top: 39.2, width: 24.1, height: 21.1, zoom: 1.9, focusY: 0.49 },
  closingFrame: { src: "/themes/celestia-frost/detail-frame.webp", mask: "/themes/celestia-frost/detail-mask.webp", aspect: 768 / 1376, left: 22.53, top: 23.04, width: 57.68, height: 53.63, zoom: 1.07, cropTop: 0, frameBottom: 88.5 },
  palette: {
    heading: "#2E3A5C",
    text: "#242B3D",
    muted: "#56607A",
    accent: "#6E86AD",
    primary: "#4F6C99",
    primaryLight: "#A9C2E3",
    primaryHover: "#3F5A84",
    bgPrimary: "#F5F7FCD9",
    bgSecondary: "#E9EEF7E6",
    surface: "#FFFFFF",
    bandFrom: "#34496E",
    bandTo: "#4F6C99",
    onBand: "#FFFFFF",
    borderDefault: "#A9C2E3",
    borderSecondary: "#DCE3EE",
    borderAccent: "#DFB4C4",
    overlayFrom: "#1A233600",
    overlayTo: "#1A2336D9",
    buttonDefault: { bg: "#4F6C99", hover: "#3F5A84", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#DFB4C4", hover: "#D3A0B3", text: "#242B3D", textHover: "#242B3D" },
    buttonGradient: {
      from: "#4F6C99",
      to: "#A46F86",
      hoverFrom: "#3F5A84",
      hoverTo: "#8E5C72",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
