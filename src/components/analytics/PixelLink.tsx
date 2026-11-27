"use client";

import type { AnchorHTMLAttributes } from "react";
import { trackPixel, type PixelEvent } from "@/lib/analytics/metaPixel";

interface PixelLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  pixelEvent: PixelEvent;
  pixelParams?: Record<string, string | number>;
}

/** Tautan biasa yang mengirim satu event Pixel saat diklik. */
export function PixelLink({ pixelEvent, pixelParams, onClick, ...rest }: PixelLinkProps) {
  return (
    <a
      {...rest}
      onClick={(e) => {
        trackPixel(pixelEvent, pixelParams);
        onClick?.(e);
      }}
    />
  );
}
