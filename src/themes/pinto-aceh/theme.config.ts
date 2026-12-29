import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Pinto Aceh Kencana — adat Aceh: gapura hitam-hijau berukir emas bermotif pintu Aceh,
 * lentera gantung, masjid kubah putih di tepi kolam, bunga melati dan cempaka.
 * Warna dari theme-tokens.json pemilik. Punya efek kelopak melati melayang dan kilau emas.
 *
 * Aset di public/themes/pinto-aceh/ (6 slot standar + 4 slot opsional).
 */
export const PINTO_ACEH_KIT: ThemeKit = {
  id: "pinto-aceh",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("pinto-aceh"),
    photoFrame: "/themes/pinto-aceh/photo-frame.webp",
    atmChip: "/themes/pinto-aceh/atm-chip.webp",
    photoMask: "/themes/pinto-aceh/photo-mask.webp",
    giftIcon: "/themes/pinto-aceh/gift-icon.svg",
    ampersand: "/themes/pinto-aceh/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#F7EFD8", "#D9A73B"], count: 12 },
    motes: { color: "#D9A73B", count: 16 },
  },
  // Cover = gapura pintu Aceh bersih (768×1376): ruang krem di bawah lentera dipakai untuk teks sampul.
  living: {
    coverTextTop: 30,
    flora: [],
  },
  // Bingkai hitam-emas di tengah gapura (768×1376): ruang krem x ±242–525, y ±325–757.
  photoFrameWindow: { aspect: 768 / 1376, left: 32.2, top: 25.0, width: 36.5, height: 30.2, shape: { left: 30.47, top: 22.09, width: 39.19, height: 35.83 }, zoom: 1.4, focusY: 0.5, radius: "38% / 20%", hideLabel: true },
  closingFrame: { src: "/themes/pinto-aceh/detail-frame.webp", mask: "/themes/pinto-aceh/detail-mask.webp", aspect: 768 / 1376, left: 20.44, top: 23.69, width: 59.24, height: 54.29, zoom: 1.05, cropTop: 0, frameBottom: 90 },
  palette: {
    heading: "#1B5E4B",
    text: "#1A1D20",
    muted: "#5A5F62",
    accent: "#9A7424",
    primary: "#1B5E4B",
    primaryLight: "#5E9886",
    primaryHover: "#134537",
    bgPrimary: "#FAF6EED9",
    bgSecondary: "#F1EBDDE6",
    surface: "#FFFCF5",
    bandFrom: "#1C1F22",
    bandTo: "#1B5E4B",
    onBand: "#FAF6EE",
    borderDefault: "#D9A73B",
    borderSecondary: "#EADFC8",
    borderAccent: "#1B5E4B",
    overlayFrom: "#1A1D2000",
    overlayTo: "#1A1D20D9",
    buttonDefault: { bg: "#1C1F22", hover: "#000000", text: "#FAF6EE", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#1B5E4B", hover: "#134537", text: "#FAF6EE", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#1C1F22",
      to: "#1B5E4B",
      hoverFrom: "#000000",
      hoverTo: "#134537",
      text: "#FAF6EE",
      textHover: "#FFFFFF",
    },
  },
};
