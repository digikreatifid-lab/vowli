import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Puri Kamboja — adat Bali: gapura puri bata merah berukir emas, lentera batu, kolam,
 * daun palem, monstera dan bunga kamboja. Warna dari theme-tokens.json pemilik.
 * Punya efek kelopak kamboja putih-kuning yang melayang pelan.
 *
 * Aset di public/themes/puri-kamboja/ (6 slot standar + 4 slot opsional).
 */
export const PURI_KAMBOJA_KIT: ThemeKit = {
  id: "puri-kamboja",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("puri-kamboja"),
    photoFrame: "/themes/puri-kamboja/photo-frame.webp",
    atmChip: "/themes/puri-kamboja/atm-chip.webp",
    photoMask: "/themes/puri-kamboja/photo-mask.webp",
    giftIcon: "/themes/puri-kamboja/gift-icon.svg",
    ampersand: "/themes/puri-kamboja/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#FBEFD2", "#F2C75C"], count: 14 },
  },
  // Cover = gapura puri bersih (768×1376): ruang krem di antara dua pilar dipakai untuk teks sampul.
  living: {
    coverTextTop: 28,
    flora: [],
  },
  // Bingkai ukir terakota di tengah gapura (768×1376): ruang krem x ±254–513, y ±371–869.
  photoFrameWindow: { aspect: 768 / 1376, left: 33.6, top: 28.2, width: 32.8, height: 34.4, shape: { left: 32.68, top: 25.51, width: 34.64, height: 39.32 }, zoom: 1.4, focusY: 0.5, radius: "40% / 16%" },
  closingFrame: { src: "/themes/puri-kamboja/detail-frame.webp", mask: "/themes/puri-kamboja/detail-mask.webp", aspect: 768 / 1376, left: 26.3, top: 25.07, width: 47.4, height: 49.71, zoom: 1.14, cropTop: 0, frameBottom: 87 },
  palette: {
    heading: "#8E3426",
    text: "#2E221B",
    muted: "#6B5A4E",
    accent: "#9A7428",
    primary: "#8E3426",
    primaryLight: "#C0705F",
    primaryHover: "#72281C",
    bgPrimary: "#FAF4EAD9",
    bgSecondary: "#F2E8D6E6",
    surface: "#FFFBF3",
    bandFrom: "#2F4A3B",
    bandTo: "#5E2519",
    onBand: "#FAF4EA",
    borderDefault: "#D4A446",
    borderSecondary: "#EBDDC4",
    borderAccent: "#8E3426",
    overlayFrom: "#2E221B00",
    overlayTo: "#2E221BD9",
    buttonDefault: { bg: "#8E3426", hover: "#72281C", text: "#FAF4EA", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#3D5E4A", hover: "#2C4536", text: "#FAF4EA", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#8E3426",
      to: "#3D5E4A",
      hoverFrom: "#72281C",
      hoverTo: "#2C4536",
      text: "#FAF4EA",
      textHover: "#FFFFFF",
    },
  },
};
