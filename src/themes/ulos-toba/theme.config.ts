import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Ulos Toba — adat Batak: gapura rumah bolon berukir gorga merah-hitam-emas, lampu gantung,
 * danau Toba berkabut, mawar marun, mawar krem dan lily putih. Warna dari theme-tokens.json pemilik.
 * Punya efek kelopak mawar yang melayang pelan.
 *
 * Aset di public/themes/ulos-toba/ (6 slot standar + 4 slot opsional).
 */
export const ULOS_TOBA_KIT: ThemeKit = {
  id: "ulos-toba",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("ulos-toba"),
    photoFrame: "/themes/ulos-toba/photo-frame.webp",
    atmChip: "/themes/ulos-toba/atm-chip.webp",
    photoMask: "/themes/ulos-toba/photo-mask.webp",
    giftIcon: "/themes/ulos-toba/gift-icon.svg",
    ampersand: "/themes/ulos-toba/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#FFFFFF", "#F6EBDD", "#8B2323"], count: 14 },
  },
  // Cover = gapura gorga bersih (768×1376): ruang kosong di tengah dipakai untuk teks sampul.
  living: {
    coverTextTop: 28,
    flora: [],
  },
  // Plakat gorga merah-emas di gapura (768×1376): ruang krem x ±223–543, y ±303–892.
  photoFrameWindow: { aspect: 768 / 1376, left: 31.2, top: 24.6, width: 37.5, height: 38.8, shape: { left: 28.65, top: 22.17, width: 42.58, height: 42.51 }, zoom: 1.4, focusY: 0.5, radius: "18% / 10%", hideLabel: true },
  closingFrame: { src: "/themes/ulos-toba/detail-frame.webp", mask: "/themes/ulos-toba/detail-mask.webp", aspect: 768 / 1376, left: 21.35, top: 20.49, width: 57.42, height: 59.01, zoom: 1.08, cropTop: 0, frameBottom: 92 },
  palette: {
    heading: "#8B2323",
    text: "#241D1B",
    muted: "#6A5A55",
    accent: "#9A7228",
    primary: "#8B2323",
    primaryLight: "#BE6A6A",
    primaryHover: "#6F1B1B",
    bgPrimary: "#F8F4ECD9",
    bgSecondary: "#F0E9DAE6",
    surface: "#FFFCF6",
    bandFrom: "#1F2429",
    bandTo: "#3A2422",
    onBand: "#F8F4EC",
    borderDefault: "#C99D4A",
    borderSecondary: "#E8DCC3",
    borderAccent: "#8B2323",
    overlayFrom: "#241D1B00",
    overlayTo: "#241D1BD9",
    buttonDefault: { bg: "#8B2323", hover: "#6F1B1B", text: "#F8F4EC", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#1F2429", hover: "#0F1316", text: "#F8F4EC", textHover: "#FFFFFF" },
    buttonGradient: {
      from: "#8B2323",
      to: "#1F2429",
      hoverFrom: "#6F1B1B",
      hoverTo: "#0F1316",
      text: "#F8F4EC",
      textHover: "#FFFFFF",
    },
  },
};
