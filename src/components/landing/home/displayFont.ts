import localFont from "next/font/local";

/** Ysabeau (OFL), huruf judul dan harga halaman depan. Sudah dipangkas ke huruf Latin, tebal 300 sampai 600. */
export const displayFont = localFont({
  src: "./fonts/ysabeau.woff2",
  weight: "300 600",
  display: "swap",
  variable: "--font-display",
  adjustFontFallback: "Arial",
});
