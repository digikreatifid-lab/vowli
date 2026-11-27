import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Terra Relief — relief plester krem bergaya taman zen: awan berukir, gunung, jembatan batu,
 * sungai pasir, pinus & bunga plum, bingkai kapsul berukir. Warna dari theme-tokens.json pemilik.
 * Punya efek kelopak bunga plum berguguran.
 */
export const TERRA_RELIEF_KIT: ThemeKit = {
  id: "terra-relief",
  frame: "arch",
  coverStyle: "plaque",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("terra-relief"),
    photoFrame: "/themes/terra-relief/photo-frame.webp",
    atmChip: "/themes/terra-relief/atm-chip.webp",
    giftIcon: "/themes/terra-relief/gift-icon.svg",
    ampersand: "/themes/terra-relief/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#F2D2C4", "#FFF8F0", "#E6C2AE"], count: 16 },
  },
  // Lubang kapsul berukir di gambar cover (768×1376): x ±200–570, y ±290–1090.
  coverPlaque: { aspect: 768 / 1376, left: 27.5, top: 28, width: 45, height: 44 },
  // Bingkai kapsul polos di langit (768×1376): x ±248–502, y ±240–780.
  photoFrameWindow: { aspect: 768 / 1376, left: 35, top: 19.5, width: 27.5, height: 35.5, zoom: 1.6, focusY: 0.37 },
  palette: {
    heading: "#4A3D30",
    text: "#362E26",
    muted: "#6B5F52",
    accent: "#8E6C3A",
    primary: "#566B54",
    primaryLight: "#B5A48B",
    primaryHover: "#465843",
    bgPrimary: "#F4EFE6D9",
    bgSecondary: "#EBE3D6E6",
    surface: "#FBF8F2",
    bandFrom: "#4A3D30",
    bandTo: "#6B5A45",
    onBand: "#FFFFFF",
    borderDefault: "#B5A48B",
    borderSecondary: "#E2D8C8",
    borderAccent: "#B68F52",
    overlayFrom: "#2A221A00",
    overlayTo: "#2A221AD9",
    buttonDefault: { bg: "#566B54", hover: "#465843", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#E2D3BC", hover: "#D6C4A8", text: "#362E26", textHover: "#362E26" },
    buttonGradient: {
      from: "#566B54",
      to: "#8E6C3A",
      hoverFrom: "#465843",
      hoverTo: "#7A5C30",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
