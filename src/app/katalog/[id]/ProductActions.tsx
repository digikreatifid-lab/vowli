"use client";

import { useEffect } from "react";
import { PixelLink } from "@/components/analytics/PixelLink";
import { ensureFbqStub, trackPixel } from "@/lib/analytics/metaPixel";

/** Tombol pesan di halaman produk katalog + event ViewContent untuk Meta (content_ids = id produk di feed). */
export function ProductActions({
  id,
  name,
  priceIdr,
  voucher,
  whatsappUrl,
}: {
  id: string;
  name: string;
  priceIdr: number;
  voucher?: string;
  whatsappUrl: string | null;
}) {
  useEffect(() => {
    ensureFbqStub();
    // Beri waktu komponen Pixel di layout memasang `init` dulu.
    const t = window.setTimeout(() => {
      trackPixel("ViewContent", { content_ids: [id], content_type: "product", content_name: name, value: priceIdr, currency: "IDR" });
    }, 1200);
    return () => window.clearTimeout(t);
  }, [id, name, priceIdr]);

  const qs = new URLSearchParams({ theme: id });
  if (voucher) qs.set("voucher", voucher);
  const eventParams = { content_ids: [id], content_type: "product", content_name: name, value: priceIdr, currency: "IDR" };

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <PixelLink
        href={`/mulai?${qs.toString()}`}
        pixelEvent="AddToCart"
        pixelParams={eventParams}
        className="inline-flex justify-center items-center px-6 py-3 rounded-full bg-[#1b1b1b] text-white text-sm font-semibold"
      >
        Pesan &amp; buat undangan sekarang
      </PixelLink>
      {whatsappUrl && (
        <PixelLink
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          pixelEvent="Contact"
          pixelParams={eventParams}
          className="inline-flex justify-center items-center px-6 py-3 rounded-full border border-black/20 bg-white text-sm font-semibold"
        >
          Tanya dulu via WhatsApp
        </PixelLink>
      )}
    </div>
  );
}
