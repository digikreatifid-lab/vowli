import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Bundo Suntiang — adat Minang: rumah gadang berukir merah marun dan emas, mahkota suntiang,
 * mawar marun dan krem. Warna dari theme-tokens.json pemilik. Punya efek kelopak mawar yang melayang pelan.
 *
 * Aset di public/themes/bundo-suntiang/ (6 slot standar + 4 slot opsional).
 */
export const BUNDO_SUNTIANG_KIT: ThemeKit = {
  id: "bundo-suntiang",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("bundo-suntiang"),
    photoFrame: "/themes/bundo-suntiang/photo-frame.webp",
    atmChip: "/themes/bundo-suntiang/atm-chip.webp",
    photoMask: "/themes/bundo-suntiang/photo-mask.webp",
    giftIcon: "/themes/bundo-suntiang/gift-icon.svg",
    ampersand: "/themes/bundo-suntiang/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#F6E9DC", "#8E2A35"], count: 14 },
  },
  // Cover = gapura rumah gadang bersih (768×1376): ruang kosong di tengah dipakai untuk teks sampul.
  living: {
    coverTextTop: 37,
    flora: [],
  },
  // Plakat emas-marun di gapura (768×1376): ruang krem x ±234–532, y ±447–941.
  photoFrameWindow: { aspect: 768 / 1376, left: 32.4, top: 35, width: 34.6, height: 31.2, shape: { left: 30.08, top: 32.12, width: 39.58, height: 36.92 }, zoom: 1.4, focusY: 0.5, radius: "18% / 10%", hideLabel: true },
  closingFrame: { src: "/themes/bundo-suntiang/detail-frame.webp", mask: "/themes/bundo-suntiang/detail-mask.webp", aspect: 768 / 1376, left: 21.22, top: 26.45, width: 57.55, height: 54.07, zoom: 1.08, cropTop: 0, frameBottom: 92 },
  palette: {
    heading: "#7E1922",
    text: "#2B1618",
    muted: "#6A5352",
    accent: "#9A7228",
    primary: "#7E1922",
    primaryLight: "#B8626A",
    primaryHover: "#64141B",
    bgPrimary: "#FAF3E8D9",
    bgSecondary: "#F2E8D8E6",
    surface: "#FFFBF4",
    bandFrom: "#5C1017",
    bandTo: "#7E1922",
    onBand: "#FAF3E8",
    borderDefault: "#D9A744",
    borderSecondary: "#E9DABD",
    borderAccent: "#7E1922",
    overlayFrom: "#2B161800",
    overlayTo: "#2B1618D9",
    buttonDefault: { bg: "#7E1922", hover: "#64141B", text: "#FAF3E8", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#1D1A18", hover: "#000000", text: "#FAF3E8", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#7E1922",
      to: "#1D1A18",
      hoverFrom: "#64141B",
      hoverTo: "#000000",
      text: "#FAF3E8",
      textHover: "#FFFFFF",
    },
  },
};
