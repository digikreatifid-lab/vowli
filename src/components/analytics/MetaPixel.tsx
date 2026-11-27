"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { ensureFbqStub, isPixelAllowedPath, META_PIXEL_ID } from "@/lib/analytics/metaPixel";

/** Dipasang sekali di root layout. Memuat Pixel hanya di halaman yang diizinkan. */
export function MetaPixel() {
  const pathname = usePathname();
  const allowed = Boolean(META_PIXEL_ID) && isPixelAllowedPath(pathname);
  const initialized = useRef(false);
  const lastTracked = useRef<string | null>(null);
  const [loadScript, setLoadScript] = useState(false);

  useEffect(() => {
    if (!allowed || !pathname) return;
    const fbq = ensureFbqStub();
    if (!initialized.current) {
      fbq("init", META_PIXEL_ID);
      initialized.current = true;
      setLoadScript(true);
    }
    if (lastTracked.current !== pathname) {
      lastTracked.current = pathname;
      fbq("track", "PageView");
    }
  }, [allowed, pathname]);

  if (!loadScript) return null;
  return (
    <Script
      id="meta-pixel"
      src="https://connect.facebook.net/en_US/fbevents.js"
      strategy="afterInteractive"
    />
  );
}
