import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Autumn Mist — lukisan cat air oriental musim gugur: daun maple & ginkgo, bulan pucat,
 * bangau, gunung berkabut, paviliun di tepi danau, bingkai merah-emas berukir.
 * Warna dari theme-tokens.json pemilik. Punya efek daun maple berguguran dan kabut tipis.
 */
export const AUTUMN_MIST_KIT: ThemeKit = {
  id: "autumn-mist",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("autumn-mist"),
    photoFrame: "/themes/autumn-mist/photo-frame.webp",
    atmChip: "/themes/autumn-mist/atm-chip.webp",
    giftIcon: "/themes/autumn-mist/gift-icon.svg",
    ampersand: "/themes/autumn-mist/ampersand.webp",
  },
  effects: {
    leaves: { colors: ["#C0392B", "#D9822B", "#E3B23C", "#A83B2D"], count: 14 },
    mist: { color: "#FFFFFF" },
  },
  // "Living flora": daun maple & ginkgo dipotong dari gambar cover jadi 2 layer transparan yang mengayun.
  // Sampul = cover.webp tanpa daun (inpaint) + layer; bingkai merah-emas (detail-frame) dipakai di kutipan.
  living: {
    coverTextTop: 22,
    flora: [
      {
        src: "/themes/autumn-mist/flora-tr.webp",
        stage: { left: 42.45, top: 0, width: 57.55, height: 40.92 },
        origin: "100% 10%",
        sway: "a",
        hero: { right: "-3%", top: "0", width: "44%" },
      },
      {
        src: "/themes/autumn-mist/flora-bl.webp",
        stage: { left: 0, top: 46.66, width: 38.67, height: 51.96 },
        origin: "0% 70%",
        sway: "b",
        hero: { left: "-3%", bottom: "-1%", width: "38%", clipTop: 24 },
      },
    ],
    // Lubang oval bingkai merah-emas (768×1376): x ±215–552, y ±338–1036.
    quoteFrame: {
      src: "/themes/autumn-mist/detail-frame.webp",
      window: { aspect: 768 / 1376, left: 29.5, top: 26, width: 41, height: 48 },
    },
  },
  // Bingkai oriental polos di langit (768×1376): x ±259–508, y ±322–827.
  photoFrameWindow: { aspect: 768 / 1376, left: 34.5, top: 24.5, width: 31, height: 34.5, zoom: 1.6, focusY: 0.42 },
  closingFrame: { src: "/themes/autumn-mist/detail-frame.webp", mask: "/themes/autumn-mist/detail-mask.webp", aspect: 768 / 1376, left: 25.39, top: 23.11, width: 49.35, height: 53.78, zoom: 1.14, cropTop: 0, frameBottom: 85 },
  palette: {
    heading: "#7E2A20",
    text: "#2B2522",
    muted: "#5E5550",
    accent: "#B0843F",
    primary: "#A83B2D",
    primaryLight: "#D9A79C",
    primaryHover: "#8C2F23",
    bgPrimary: "#F5EFE4D9",
    bgSecondary: "#EDE4D4E6",
    surface: "#FBF8F2",
    bandFrom: "#4A5859",
    bandTo: "#6A7A7A",
    onBand: "#FFFFFF",
    borderDefault: "#C9B59A",
    borderSecondary: "#E6DAC8",
    borderAccent: "#C89B54",
    overlayFrom: "#2B252200",
    overlayTo: "#2B2522D9",
    buttonDefault: { bg: "#A83B2D", hover: "#8C2F23", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#EADCC4", hover: "#DFCDAE", text: "#2B2522", textHover: "#2B2522" },
    buttonGradient: {
      from: "#A83B2D",
      to: "#C89B54",
      hoverFrom: "#8C2F23",
      hoverTo: "#B0843F",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
