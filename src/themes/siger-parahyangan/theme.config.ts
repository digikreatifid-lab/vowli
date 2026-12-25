import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Siger Parahyangan — adat Sunda: gapura ukir putih-sage bermahkota siger, untaian melati,
 * awan mega mendung, bukit Parahyangan berkabut, melati dan anggrek bulan putih.
 * Warna dari theme-tokens.json pemilik. Punya efek kelopak melati melayang dan kabut tipis.
 *
 * Aset di public/themes/siger-parahyangan/ (6 slot standar + 4 slot opsional).
 */
export const SIGER_PARAHYANGAN_KIT: ThemeKit = {
  id: "siger-parahyangan",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("siger-parahyangan"),
    photoFrame: "/themes/siger-parahyangan/photo-frame.webp",
    atmChip: "/themes/siger-parahyangan/atm-chip.webp",
    photoMask: "/themes/siger-parahyangan/photo-mask.webp",
    giftIcon: "/themes/siger-parahyangan/gift-icon.svg",
    ampersand: "/themes/siger-parahyangan/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#EEF2EC", "#C9B27C"], count: 12 },
    mist: { color: "#FFFFFF" },
  },
  // Cover = gapura siger bersih (768×1376): langit kosong di bawah untaian melati dipakai untuk teks sampul.
  living: {
    coverTextTop: 31,
    flora: [],
  },
  // Bingkai kartus perak di tengah gapura (768×1376): ruang putih x ±227–539, y ±428–948.
  photoFrameWindow: { aspect: 768 / 1376, left: 31.6, top: 32.5, width: 37.0, height: 34.6, shape: { left: 28.78, top: 30.38, width: 42.32, height: 39.1 }, zoom: 1.4, focusY: 0.5, radius: "38% / 24%", hideLabel: true },
  closingFrame: { src: "/themes/siger-parahyangan/detail-frame.webp", mask: "/themes/siger-parahyangan/detail-mask.webp", aspect: 768 / 1376, left: 24.09, top: 24.56, width: 51.95, height: 51.67, zoom: 1.14, cropTop: 0, frameBottom: 87 },
  palette: {
    heading: "#4F6B60",
    text: "#28332E",
    muted: "#5F6B66",
    accent: "#8A7340",
    primary: "#4F6B60",
    primaryLight: "#8FA79D",
    primaryHover: "#3C5249",
    bgPrimary: "#F8F7F4D9",
    bgSecondary: "#EEF1EDE6",
    surface: "#FDFDFB",
    bandFrom: "#3C5249",
    bandTo: "#5E6B78",
    onBand: "#F8F7F4",
    borderDefault: "#C9B27C",
    borderSecondary: "#E1E5E0",
    borderAccent: "#4F6B60",
    overlayFrom: "#28332E00",
    overlayTo: "#28332ED9",
    buttonDefault: { bg: "#4F6B60", hover: "#3C5249", text: "#F8F7F4", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#5E6B78", hover: "#4A5560", text: "#F8F7F4", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#4F6B60",
      to: "#5E6B78",
      hoverFrom: "#3C5249",
      hoverTo: "#4A5560",
      text: "#F8F7F4",
      textHover: "#FFFFFF",
    },
  },
};
