import { kitAssetPaths, type ThemeKit } from "@/themes/kit/types";

/**
 * Serenade Lotus — paviliun kubah hijau toska di atas kolam teratai, bunga sakura
 * lavender, dan bingkai cermin toska-emas. Warna dari theme-tokens.json pemilik.
 *
 * Aset di public/themes/serenade-lotus/ (6 slot standar + 4 slot opsional).
 */
export const SERENADE_LOTUS_KIT: ThemeKit = {
  id: "serenade-lotus",
  frame: "arch",
  coverStyle: "open",
  scriptTitle: "The Wedding of",
  assets: {
    ...kitAssetPaths("serenade-lotus"),
    photoFrame: "/themes/serenade-lotus/photo-frame.webp",
    atmChip: "/themes/serenade-lotus/atm-chip.webp",
    giftIcon: "/themes/serenade-lotus/gift-icon.svg",
    ampersand: "/themes/serenade-lotus/ampersand.webp",
  },
  // Cover bersih (kolam teratai); tirai bunga kiri/kanan jadi layer animasi.
  living: {
    coverTextTop: 34,
    coverSplit: true,
    flora: [
      {
        src: "/themes/serenade-lotus/flora-tl.webp",
        stage: { left: -3, top: -1.5, width: 42, height: 65 },
        origin: "0% 8%",
        sway: "a",
        hero: { left: "-3%", top: "0", width: "30%" },
      },
      {
        src: "/themes/serenade-lotus/flora-tr.webp",
        stage: { left: 61, top: -1.5, width: 42, height: 65 },
        origin: "100% 8%",
        sway: "b",
        hero: { right: "-3%", top: "0", width: "30%" },
      },
    ],
  },
  // Plakat kosong di atas paviliun (768×1376); plakat ada di bagian atas gambar.
  photoFrameWindow: { aspect: 768 / 1376, left: 33.7, top: 10.8, width: 32.3, height: 33.3, zoom: 1.45, focusY: 0.3 },
  closingFrame: { src: "/themes/serenade-lotus/detail-frame.webp", mask: "/themes/serenade-lotus/detail-mask.webp", aspect: 768 / 1376, left: 21.48, top: 19.91, width: 57.16, height: 59.81, zoom: 1.08, cropTop: 0, frameBottom: 91 },
  palette: {
    heading: "#1E515E",
    text: "#2F293B",
    muted: "#5D566B",
    accent: "#A07A32",
    primary: "#2E6F7E",
    primaryLight: "#6FA9B5",
    primaryHover: "#245A66",
    bgPrimary: "#F8F5FAD9",
    bgSecondary: "#EFE8F3E6",
    surface: "#FFFDFE",
    bandFrom: "#245A66",
    bandTo: "#2E6F7E",
    onBand: "#FFFFFF",
    borderDefault: "#D4A857",
    borderSecondary: "#E3D6E6",
    borderAccent: "#2E6F7E",
    overlayFrom: "#1E3A4200",
    overlayTo: "#1E3A42D9",
    buttonDefault: { bg: "#2E6F7E", hover: "#245A66", text: "#FFFFFF", textHover: "#FFFFFF" },
    buttonSecondary: { bg: "#D698B8", hover: "#C783A6", text: "#2F293B", textHover: "#2F293B" },
    buttonGradient: {
      from: "#2E6F7E",
      to: "#A0627F",
      hoverFrom: "#245A66",
      hoverTo: "#8A5170",
      text: "#FFFFFF",
      textHover: "#FFFFFF",
    },
  },
};
