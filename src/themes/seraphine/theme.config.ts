import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Seraphine — tema Theme Kit pertama.
 * Ganti warna di sini, ganti gambar di public/themes/seraphine/ (nama file tetap).
 */
export const SERAPHINE_KIT: ThemeKit = {
  id: "seraphine",
  frame: "oval",
  coverStyle: "medallion",
  scriptTitle: "The Wedding of",
  assets: kitAssetPaths("seraphine"),
  palette: {
    heading: "#4B587A",
    text: "#4B587A",
    muted: "#687597",
    accent: "#B69050",
    primary: "#8094C9",
    primaryLight: "#AFC0E6",
    primaryHover: "#667CB6",
    bgPrimary: "#F7F4F8CC",
    bgSecondary: "#EEF1FAE6",
    surface: "#FBF8FA",
    bandFrom: "#4B587A",
    bandTo: "#8094C9",
    onBand: "#FFFFFF",
    borderDefault: "#4B587A",
    borderSecondary: "#D8C2CE",
    borderAccent: "#873E46",
    overlayFrom: "#4B587A00",
    overlayTo: "#4B587AE6",
    buttonDefault: { bg: "#8094C9", hover: "#667CB6", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#E4B9C9", hover: "#D39FB5", text: "#3F2B38", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#8094C9",
      to: "#E4B9C9",
      hoverFrom: "#667CB6",
      hoverTo: "#D39FB5",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
