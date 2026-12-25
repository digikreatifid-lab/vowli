import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Gigi Balang — adat Betawi: rumah panggung hijau dengan lisplang gigi balang emas, lampu gantung,
 * pagar balustrade, mawar merah dan melati putih. Warna dari theme-tokens.json pemilik.
 * Punya efek kelopak melati dan mawar yang melayang pelan.
 *
 * Aset di public/themes/gigi-balang/ (6 slot standar + 4 slot opsional).
 */
export const GIGI_BALANG_KIT: ThemeKit = {
  id: "gigi-balang",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("gigi-balang"),
    photoFrame: "/themes/gigi-balang/photo-frame.webp",
    atmChip: "/themes/gigi-balang/atm-chip.webp",
    photoMask: "/themes/gigi-balang/photo-mask.webp",
    giftIcon: "/themes/gigi-balang/gift-icon.svg",
    ampersand: "/themes/gigi-balang/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#F9F1E0", "#D9697A"], count: 14 },
  },
  // Cover = beranda rumah panggung bersih (768×1376): ruang kosong di tengah dipakai untuk teks sampul.
  living: {
    coverTextTop: 27,
    flora: [],
  },
  // Plakat hijau-emas di beranda (768×1376): ruang krem x ±214–553, y ±353–940.
  photoFrameWindow: { aspect: 768 / 1376, left: 29.9, top: 28.5, width: 40.1, height: 37.7, shape: { left: 27.08, top: 25.58, width: 45.44, height: 43.17 }, zoom: 1.4, focusY: 0.5, radius: "18% / 10%" },
  closingFrame: { src: "/themes/gigi-balang/detail-frame.webp", mask: "/themes/gigi-balang/detail-mask.webp", aspect: 768 / 1376, left: 22.53, top: 22.46, width: 54.95, height: 55.81, zoom: 1.13, cropTop: 0, frameBottom: 90 },
  palette: {
    heading: "#174A37",
    text: "#1E2B24",
    muted: "#52665B",
    accent: "#9A7228",
    primary: "#1D5E46",
    primaryLight: "#6FA38D",
    primaryHover: "#174A37",
    bgPrimary: "#FAF6ECD9",
    bgSecondary: "#F1EBD9E6",
    surface: "#FFFDF7",
    bandFrom: "#174A37",
    bandTo: "#1D5E46",
    onBand: "#FAF6EC",
    borderDefault: "#D9A63A",
    borderSecondary: "#E8DDBF",
    borderAccent: "#A62C3B",
    overlayFrom: "#1E2B2400",
    overlayTo: "#1E2B24D9",
    buttonDefault: { bg: "#1D5E46", hover: "#174A37", text: "#FAF6EC", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#A62C3B", hover: "#8A2230", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#1D5E46",
      to: "#A62C3B",
      hoverFrom: "#174A37",
      hoverTo: "#8A2230",
      text: "#FAF6EC",
      textHover: "#FFFFFF",
    },
  },
};
