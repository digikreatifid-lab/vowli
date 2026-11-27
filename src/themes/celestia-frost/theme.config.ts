import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Celestia Frost — taman kristal es bersalju dengan lengkungan kaca, mawar putih,
 * hydrangea biru-pink, dan bingkai cermin perak. Warna dari theme-tokens.json pemilik.
 * Punya efek hujan salju (effects.snow).
 */
export const CELESTIA_FROST_KIT: ThemeKit = {
  id: "celestia-frost",
  frame: "arch",
  coverStyle: "plaque",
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
  // Lubang oval cermin perak di gambar cover (768×1376).
  coverPlaque: { aspect: 768 / 1376, left: 25, top: 31, width: 50, height: 46 },
  // Plakat kosong di tengah lengkungan kaca (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 37.8, top: 39.2, width: 24.1, height: 21.1, zoom: 1.9, focusY: 0.49 },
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
