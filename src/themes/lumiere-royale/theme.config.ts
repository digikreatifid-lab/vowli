import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Lumière Royale — ballroom gading dengan lampu kristal, gapura pualam, guci mawar
 * peach-dusty rose, dan bingkai cermin emas barok. Warna dari theme-tokens.json pemilik.
 */
export const LUMIERE_ROYALE_KIT: ThemeKit = {
  id: "lumiere-royale",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("lumiere-royale"),
    photoFrame: "/themes/lumiere-royale/photo-frame.webp",
    atmChip: "/themes/lumiere-royale/atm-chip.webp",
    giftIcon: "/themes/lumiere-royale/gift-icon.svg",
    ampersand: "/themes/lumiere-royale/ampersand.webp",
  },
  // Cover bersih (lengkung gerbang + lampu kristal); buket sudut bawah jadi layer animasi.
  living: {
    coverTextTop: 39,
    coverSplit: true,
    flora: [
      {
        src: "/themes/lumiere-royale/flora-bl.webp",
        stage: { left: -14.4, top: 59.9, width: 45.8, height: 32.7 },
        origin: "18% 92%",
        sway: "a",
      },
      {
        src: "/themes/lumiere-royale/flora-br.webp",
        stage: { left: 68.6, top: 59.9, width: 45.8, height: 32.7 },
        origin: "82% 92%",
        sway: "b",
      },
    ],
  },
  // Plakat kosong di dalam gapura pualam (768×1376); plakat ada di bagian bawah gambar.
  photoFrameWindow: { aspect: 768 / 1376, left: 35.8, top: 49.7, width: 30.2, height: 27.5, zoom: 1.6, focusY: 0.62, radius: "14% / 7%" },
  closingFrame: { src: "/themes/lumiere-royale/detail-frame.webp", mask: "/themes/lumiere-royale/detail-mask.webp", aspect: 768 / 1376, left: 20.83, top: 22.97, width: 58.46, height: 54.94, zoom: 1.06, cropTop: 0, frameBottom: 88.5 },
  palette: {
    heading: "#5A4130",
    text: "#3A2D28",
    muted: "#6B5A50",
    accent: "#9C7433",
    primary: "#9C7433",
    primaryLight: "#C99E4E",
    primaryHover: "#84612A",
    bgPrimary: "#FAF6F0D9",
    bgSecondary: "#F2EAE0E6",
    surface: "#FFFCF8",
    bandFrom: "#5A4130",
    bandTo: "#7A5A3C",
    onBand: "#FFFFFF",
    borderDefault: "#C99E4E",
    borderSecondary: "#E8DCCB",
    borderAccent: "#B97D86",
    overlayFrom: "#2A1F1A00",
    overlayTo: "#2A1F1AD9",
    buttonDefault: { bg: "#8E6A2E", hover: "#7A5A26", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#E8C9CE", hover: "#DDB3BA", text: "#3A2D28", textHover: "#3A2D28" },
    buttonGradient: {
      from: "#9C7433",
      to: "#9A5F69",
      hoverFrom: "#84612A",
      hoverTo: "#844F58",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
