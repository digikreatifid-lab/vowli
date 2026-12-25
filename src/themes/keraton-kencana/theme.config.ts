import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Keraton Kencana — adat Jawa: gapura kayu jati berukir emas, lampu gantung, untaian melati,
 * bunga sedap malam dan anggrek krem, bingkai plakat berukir. Warna dari theme-tokens.json pemilik.
 * Punya efek kelopak melati yang melayang pelan.
 *
 * Aset di public/themes/keraton-kencana/ (6 slot standar + 4 slot opsional).
 */
export const KERATON_KENCANA_KIT: ThemeKit = {
  id: "keraton-kencana",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("keraton-kencana"),
    photoFrame: "/themes/keraton-kencana/photo-frame.webp",
    atmChip: "/themes/keraton-kencana/atm-chip.webp",
    photoMask: "/themes/keraton-kencana/photo-mask.webp",
    giftIcon: "/themes/keraton-kencana/gift-icon.svg",
    ampersand: "/themes/keraton-kencana/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#F8F1DF", "#EFDDB4"], count: 14 },
  },
  // Cover = gapura bersih (768×1376): ruang kosong di tengah dipakai untuk teks sampul.
  living: {
    coverTextTop: 31,
    flora: [],
  },
  // Plakat berukir di gapura (768×1376): ruang krem x ±209–558, y ±395–957.
  photoFrameWindow: { aspect: 768 / 1376, left: 29.4, top: 31.3, width: 41.2, height: 36.8, shape: { left: 26.56, top: 28.42, width: 46.74, height: 42.51 }, zoom: 1.4, focusY: 0.5, radius: "18% / 10%" },
  closingFrame: { src: "/themes/keraton-kencana/detail-frame.webp", mask: "/themes/keraton-kencana/detail-mask.webp", aspect: 768 / 1376, left: 26.04, top: 23.98, width: 48.31, height: 52.91, zoom: 1.14, cropTop: 0, frameBottom: 91 },
  palette: {
    heading: "#422B1F",
    text: "#2C1D15",
    muted: "#6B5646",
    accent: "#9A7430",
    primary: "#422B1F",
    primaryLight: "#8A6A55",
    primaryHover: "#2F1D14",
    bgPrimary: "#F7F1E5D9",
    bgSecondary: "#EFE5D2E6",
    surface: "#FFFBF2",
    bandFrom: "#2F1D14",
    bandTo: "#4A3223",
    onBand: "#F7F1E5",
    borderDefault: "#C99D4A",
    borderSecondary: "#E4D6B8",
    borderAccent: "#4E6B4C",
    overlayFrom: "#2C1D1500",
    overlayTo: "#2C1D15D9",
    buttonDefault: { bg: "#422B1F", hover: "#2F1D14", text: "#F7F1E5", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#4E6B4C", hover: "#3F583E", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#422B1F",
      to: "#4E6B4C",
      hoverFrom: "#2F1D14",
      hoverTo: "#3F583E",
      text: "#F7F1E5",
      textHover: "#FFFFFF",
    },
  },
};
