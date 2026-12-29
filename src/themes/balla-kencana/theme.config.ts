import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Balla Kencana — adat Bugis-Makassar: gapura rumah panggung hijau toska berukir emas,
 * mahkota emas, lentera gantung, perahu pinisi di laut senja, anggrek ungu dan mawar putih.
 * Warna dari theme-tokens.json pemilik. Punya efek kelopak anggrek melayang dan kilau emas.
 *
 * Aset di public/themes/balla-kencana/ (6 slot standar + 4 slot opsional).
 */
export const BALLA_KENCANA_KIT: ThemeKit = {
  id: "balla-kencana",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("balla-kencana"),
    photoFrame: "/themes/balla-kencana/photo-frame.webp",
    atmChip: "/themes/balla-kencana/atm-chip.webp",
    photoMask: "/themes/balla-kencana/photo-mask.webp",
    giftIcon: "/themes/balla-kencana/gift-icon.svg",
    ampersand: "/themes/balla-kencana/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#A62C62", "#FFFFFF", "#F3E6C8"], count: 12 },
    motes: { color: "#DFA93B", count: 16 },
  },
  // Cover = gapura balla bersih (768×1376): ruang krem di bawah lentera dipakai untuk teks sampul.
  living: {
    coverTextTop: 30,
    flora: [],
  },
  // Bingkai toska-emas di tengah gapura (768×1376): ruang krem x ±212–555, y ±377–952.
  photoFrameWindow: { aspect: 768 / 1376, left: 28.9, top: 28.7, width: 42.0, height: 38.9, shape: { left: 27.08, top: 26.82, width: 45.96, height: 43.39 }, zoom: 1.4, focusY: 0.5, radius: "36% / 20%", hideLabel: true },
  closingFrame: { src: "/themes/balla-kencana/detail-frame.webp", mask: "/themes/balla-kencana/detail-mask.webp", aspect: 768 / 1376, left: 23.18, top: 25.15, width: 53.78, height: 51.24, zoom: 1.14, cropTop: 0, frameBottom: 88.5 },
  palette: {
    heading: "#165A68",
    text: "#1B2A30",
    muted: "#55666C",
    accent: "#9A7424",
    primary: "#165A68",
    primaryLight: "#5E98A4",
    primaryHover: "#0F4450",
    bgPrimary: "#FAF6EED9",
    bgSecondary: "#F1EBDDE6",
    surface: "#FFFCF5",
    bandFrom: "#0F4450",
    bandTo: "#6E1E44",
    onBand: "#FAF6EE",
    borderDefault: "#DFA93B",
    borderSecondary: "#EADFC8",
    borderAccent: "#165A68",
    overlayFrom: "#1B2A3000",
    overlayTo: "#1B2A30D9",
    buttonDefault: { bg: "#165A68", hover: "#0F4450", text: "#FAF6EE", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#A62C62", hover: "#82204C", text: "#FAF6EE", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#165A68",
      to: "#A62C62",
      hoverFrom: "#0F4450",
      hoverTo: "#82204C",
      text: "#FAF6EE",
      textHover: "#FFFFFF",
    },
  },
};
