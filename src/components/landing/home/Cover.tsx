import type { CSSProperties } from "react";
import { luminance } from "@/components/landing/home/contrast";
import type { LandingTheme } from "@/components/landing/home/landingThemes";

/** Gambar sampul tema dengan nama pasangan (dan tanggal, di dalam HP) di atasnya. */
export function Cover({
  theme,
  bride,
  groom,
  date,
  sizes,
  eager = false,
}: {
  theme: LandingTheme;
  bride: string;
  groom: string;
  /** Tanggal siap baca. Hanya dipakai sampul besar di dalam HP. */
  date?: string;
  sizes: string;
  eager?: boolean;
}) {
  // Kata terpanjang menentukan ukuran huruf, supaya nama panjang tetap muat di sampul.
  const word = Math.max(3, ...`${bride} ${groom}`.split(/\s+/).map((w) => w.length));
  const long = Math.max(bride.length, groom.length) > 12;
  return (
    <span className="vk-cover" data-tone={luminance(theme.coverInk) > 0.3 ? "light" : "dark"} style={{ color: theme.coverInk }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/katalog/mini/${theme.id}-480.webp`}
        srcSet={`/katalog/mini/${theme.id}-240.webp 240w, /katalog/mini/${theme.id}-480.webp 480w`}
        sizes={sizes}
        alt=""
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        draggable={false}
      />
      <span className="vk-cover-names" data-long={long} style={{ "--top": theme.coverTop, "--word": word } as CSSProperties}>
        <span>{bride}</span>
        <span>&amp;</span>
        <span>{groom}</span>
        {date && <span className="vk-cover-date">{date}</span>}
      </span>
    </span>
  );
}
