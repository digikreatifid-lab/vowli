import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Sylvan Mist — hutan pinus berkabut, burung merak di dahan berlumut, pakis, magnolia
 * putih, dan bingkai cermin hijau hutan bertepi emas. Warna dari theme-tokens.json pemilik.
 */
export const SYLVAN_MIST_KIT: ThemeKit = {
  id: "sylvan-mist",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("sylvan-mist"),
    photoFrame: "/themes/sylvan-mist/photo-frame.webp",
    atmChip: "/themes/sylvan-mist/atm-chip.webp",
    giftIcon: "/themes/sylvan-mist/gift-icon.svg",
    ampersand: "/themes/sylvan-mist/ampersand.webp",
  },
  // Cover bersih (hutan berkabut + merak); buket sudut atas jadi layer animasi.
  living: {
    coverTextTop: 30,
    coverSplit: true,
    flora: [
      {
        src: "/themes/sylvan-mist/flora-tl.webp",
        stage: { left: -14.4, top: -6, width: 53.3, height: 33.5 },
        origin: "12% 10%",
        sway: "a",
        hero: { left: "-6%", top: "0", width: "36%" },
      },
      {
        src: "/themes/sylvan-mist/flora-tr.webp",
        stage: { left: 63.2, top: -5.4, width: 51.7, height: 32.6 },
        origin: "88% 10%",
        sway: "b",
        hero: { right: "-6%", top: "0", width: "34%" },
      },
    ],
  },
  // Plakat oval kosong di atas hutan (768×1376).
  photoFrameWindow: { aspect: 768 / 1376, left: 31.5, top: 24.3, width: 37, height: 31.4, zoom: 1.3, focusY: 0.42 },
  closingFrame: { src: "/themes/sylvan-mist/detail-frame.webp", mask: "/themes/sylvan-mist/detail-mask.webp", aspect: 768 / 1376, left: 21.61, top: 21.37, width: 56.77, height: 58.36, zoom: 1.09, cropTop: 0, frameBottom: 89 },
  palette: {
    heading: "#244F44",
    text: "#1E2E28",
    muted: "#4F6158",
    accent: "#9A7834",
    primary: "#244F44",
    primaryLight: "#7C9A86",
    primaryHover: "#1B3D34",
    bgPrimary: "#F4F7F4D9",
    bgSecondary: "#E8EFE9E6",
    surface: "#FCFDFB",
    bandFrom: "#1B3D34",
    bandTo: "#244F44",
    onBand: "#FFFFFF",
    borderDefault: "#C8A055",
    borderSecondary: "#D5E0D7",
    borderAccent: "#244F44",
    overlayFrom: "#13241F00",
    overlayTo: "#13241FD9",
    buttonDefault: { bg: "#244F44", hover: "#1B3D34", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#C8A055", hover: "#B8913F", text: "#1E2E28", textHover: "#1E2E28" },
    buttonGradient: {
      from: "#244F44",
      to: "#8F7231",
      hoverFrom: "#1B3D34",
      hoverTo: "#7C622A",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
