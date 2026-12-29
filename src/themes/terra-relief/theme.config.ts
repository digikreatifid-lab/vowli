import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Terra Relief — relief plester krem bergaya taman zen: awan berukir, gunung, jembatan batu,
 * sungai pasir, pinus & bunga plum, bingkai kapsul berukir. Warna dari theme-tokens.json pemilik.
 * Punya efek kelopak bunga plum berguguran.
 */
export const TERRA_RELIEF_KIT: ThemeKit = {
  id: "terra-relief",
  frame: "arch",
  coverStyle: "open",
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
  // Cover bersih (768×1376); ranting pinus kanan dipotong jadi layer animasi (flora-tr.webp).
  living: {
    coverTextTop: 13,
    coverSplit: true,
    flora: [
      {
        src: "/themes/terra-relief/flora-tr.webp",
        stage: { left: 54.95, top: 20.93, width: 45.05, height: 28.78 },
        origin: "100% 20%",
        sway: "a",
      },
      {
        src: "/themes/terra-relief/flora-br.webp",
        stage: { left: 58, top: 69, width: 46, height: 29 },
        origin: "88% 84%",
        sway: "b",
      },
    ],
  },
  // Bingkai kapsul polos di langit (768×1376): x ±248–502, y ±240–780.
  photoFrameWindow: { aspect: 768 / 1376, left: 35, top: 19.5, width: 27.5, height: 35.5, zoom: 1.6, focusY: 0.37 },
  closingFrame: { src: "/themes/terra-relief/detail-frame.webp", mask: "/themes/terra-relief/detail-mask.webp", aspect: 768 / 1376, left: 25.0, top: 21.0, width: 49.35, height: 57.85, zoom: 1.14, cropTop: 0, frameBottom: 89 },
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
