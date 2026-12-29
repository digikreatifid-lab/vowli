import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Zen Harmony — lukisan cat air zen bernuansa lavender: bunga plum, pinus, bulan keemasan,
 * gunung berkabut, kolam koi, bingkai lavender berukir. Warna dari theme-tokens.json pemilik.
 * Punya efek kelopak plum lavender berguguran dan butiran cahaya emas yang melayang naik.
 */
export const ZEN_HARMONY_KIT: ThemeKit = {
  id: "zen-harmony",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("zen-harmony"),
    photoFrame: "/themes/zen-harmony/photo-frame.webp",
    atmChip: "/themes/zen-harmony/atm-chip.webp",
    giftIcon: "/themes/zen-harmony/gift-icon.svg",
    ampersand: "/themes/zen-harmony/ampersand.webp",
  },
  effects: {
    petals: { colors: ["#C8B3DC", "#EDE3F5", "#B39CCB"], count: 14 },
    motes: { color: "#D9B675", count: 18 },
  },
  // "Living flora": ranting plum/pinus dipotong dari gambar cover jadi layer transparan yang mengayun.
  // Sampul = cover.webp tanpa ranting (inpaint) + 2 layer; bingkai ukir lavender (detail-frame) dipakai di kutipan.
  living: {
    coverTextTop: 33,
    flora: [
      {
        src: "/themes/zen-harmony/flora-tl.webp",
        stage: { left: 0, top: 0, width: 74.87, height: 33.58 },
        origin: "0% 12%",
        sway: "a",
        hero: { left: "-4%", top: "0", width: "60%" },
      },
      {
        src: "/themes/zen-harmony/flora-br.webp",
        stage: { left: 48.05, top: 48.55, width: 51.95, height: 51.45 },
        origin: "100% 78%",
        sway: "b",
        hero: { right: "-3%", bottom: "-1%", width: "46%", clipTop: 48 },
      },
    ],
    // Lubang oval bingkai lavender (768×1376): x ±196–571, y ±320–1055.
    quoteFrame: {
      src: "/themes/zen-harmony/detail-frame.webp",
      window: { aspect: 768 / 1376, left: 26.5, top: 24.5, width: 47, height: 51 },
    },
  },
  // Bingkai oriental polos di langit (768×1376): x ±259–508, y ±370–832.
  photoFrameWindow: { aspect: 768 / 1376, left: 34.5, top: 27.5, width: 31, height: 32.5, zoom: 1.6, focusY: 0.44 },
  closingFrame: { src: "/themes/zen-harmony/detail-frame.webp", mask: "/themes/zen-harmony/detail-mask.webp", aspect: 768 / 1376, left: 22.53, top: 21.73, width: 54.3, height: 56.47, zoom: 1.14, cropTop: 0, frameBottom: 90 },
  palette: {
    heading: "#4F4560",
    text: "#332C38",
    muted: "#665D6E",
    accent: "#A9884A",
    primary: "#6E637B",
    primaryLight: "#C8BBD4",
    primaryHover: "#5A5066",
    bgPrimary: "#F6F2EED9",
    bgSecondary: "#EEE8EEE6",
    surface: "#FCFAF8",
    bandFrom: "#5A5066",
    bandTo: "#7D7190",
    onBand: "#FFFFFF",
    borderDefault: "#C8BBD4",
    borderSecondary: "#E6DEE8",
    borderAccent: "#D9B675",
    overlayFrom: "#332C3800",
    overlayTo: "#332C38D9",
    buttonDefault: { bg: "#6E637B", hover: "#5A5066", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#E6DCEC", hover: "#D9CCE2", text: "#332C38", textHover: "#332C38" },
    buttonGradient: {
      from: "#6E637B",
      to: "#B39A6A",
      hoverFrom: "#5A5066",
      hoverTo: "#9C8455",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
