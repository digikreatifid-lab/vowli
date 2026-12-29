import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Songket Sriwijaya — adat Palembang: gapura marun berukir emas bermotif songket, mahkota
 * teratai emas, lentera gantung, Sungai Musi berkilau, teratai merah muda dan putih.
 * Warna dari theme-tokens.json pemilik. Punya efek kelopak teratai melayang dan kilau emas songket.
 *
 * Aset di public/themes/songket-sriwijaya/ (6 slot standar + 4 slot opsional).
 */
export const SONGKET_SRIWIJAYA_KIT: ThemeKit = {
  id: "songket-sriwijaya",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("songket-sriwijaya"),
    photoFrame: "/themes/songket-sriwijaya/photo-frame.webp",
    atmChip: "/themes/songket-sriwijaya/atm-chip.webp",
    photoMask: "/themes/songket-sriwijaya/photo-mask.webp",
    giftIcon: "/themes/songket-sriwijaya/gift-icon.svg",
    ampersand: "/themes/songket-sriwijaya/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#E8A0B4", "#FBF5EC", "#C7476A"], count: 12 },
    motes: { color: "#E0AE3E", count: 18 },
  },
  // Cover = gapura songket bersih (768×1376): ruang krem di bawah lentera dipakai untuk teks sampul.
  living: {
    coverTextTop: 30,
    flora: [],
  },
  // Bingkai marun-emas di tengah gapura (768×1376): ruang krem x ±204–555, y ±386–932.
  photoFrameWindow: { aspect: 768 / 1376, left: 27.9, top: 29.1, width: 43.0, height: 37.8, shape: { left: 26.17, top: 26.24, width: 47.14, height: 43.46 }, zoom: 1.4, focusY: 0.5, radius: "36% / 20%" },
  closingFrame: { src: "/themes/songket-sriwijaya/detail-frame.webp", mask: "/themes/songket-sriwijaya/detail-mask.webp", aspect: 768 / 1376, left: 24.61, top: 23.55, width: 50.78, height: 54.51, zoom: 1.14, cropTop: 0, frameBottom: 91 },
  palette: {
    heading: "#8C1D3A",
    text: "#2C141E",
    muted: "#6B5058",
    accent: "#9C7424",
    primary: "#8C1D3A",
    primaryLight: "#C26A82",
    primaryHover: "#6E142C",
    bgPrimary: "#FBF5ECD9",
    bgSecondary: "#F4EADBE6",
    surface: "#FFFBF4",
    bandFrom: "#4A1832",
    bandTo: "#6E142C",
    onBand: "#FBF5EC",
    borderDefault: "#E0AE3E",
    borderSecondary: "#EEDFC6",
    borderAccent: "#8C1D3A",
    overlayFrom: "#2C141E00",
    overlayTo: "#2C141ED9",
    buttonDefault: { bg: "#8C1D3A", hover: "#6E142C", text: "#FBF5EC", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#4A1832", hover: "#351023", text: "#FBF5EC", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#8C1D3A",
      to: "#4A1832",
      hoverFrom: "#6E142C",
      hoverTo: "#351023",
      text: "#FBF5EC",
      textHover: "#FFFFFF",
    },
  },
};
