import localFont from "next/font/local";

/** Newsreader (OFL), huruf judul halaman depan. Sudah dipangkas ke huruf Latin dan ukuran besar. */
export const displayFont = localFont({
  src: "./fonts/newsreader-display.woff2",
  weight: "300 450",
  display: "swap",
  variable: "--font-display",
  adjustFontFallback: "Times New Roman",
});
