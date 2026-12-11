import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/plus-jakarta-sans/wght-italic.css";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource/pinyon-script/latin-400.css";
import "./globals.css";
import { MetaPixel } from "@/components/analytics/MetaPixel";
import { VoucherCapture } from "@/components/analytics/VoucherCapture";

export const metadata: Metadata = {
  // Tanpa ini, canonical dan og:url relatif di halaman blog bisa menunjuk ke localhost di server produksi.
  metadataBase: new URL((process.env.NEXT_PUBLIC_APP_URL || "https://vowli.art").replace(/\/+$/, "")),
  title: {
    default: "Vowli — Buat Undangan Pernikahan Sendiri, Siap Sebar dalam 5 Menit",
    template: "%s · Vowli",
  },
  description:
    "Pilih tema interaktif, isi data mempelai langsung dari HP, dan lihat pratinjaunya seketika. Coba gratis, bayar lewat QRIS saat siap aktif 1 tahun.",
  other: {
    "facebook-domain-verification": "dhikdrhvz2u4cwcz0suxbuio22ytti",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#142F32] antialiased">
        {children}
        <MetaPixel />
        <VoucherCapture />
      </body>
    </html>
  );
}
