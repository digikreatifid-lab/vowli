"use client";

import type { CSSProperties } from "react";

/**
 * Galeri foto dua kolom yang mengikuti bentuk asli tiap foto (potret atau lanskap).
 * Foto tidak dipotong sehingga kepala/wajah tidak terpotong. Urutan baca tetap
 * kiri-kanan sesuai urutan unggah: foto ke-1 kolom kiri, ke-2 kolom kanan, dst.
 */
export function GalleryGrid({
  photos,
  altPrefix,
  onOpen,
  tileStyle,
}: {
  photos: string[];
  altPrefix: string;
  onOpen: (index: number) => void;
  tileStyle?: CSSProperties;
}) {
  const columns: Array<Array<{ url: string; index: number }>> = [[], []];
  photos.forEach((url, index) => {
    columns[index % 2]!.push({ url, index });
  });

  return (
    <div className="flex items-start gap-2.5">
      {columns.map((col, c) => (
        <div key={c} className="flex-1 min-w-0 flex flex-col gap-2.5">
          {col.map(({ url, index }) => (
            <button
              key={`${url}-${index}`}
              type="button"
              onClick={() => onOpen(index)}
              className="group relative block w-full overflow-hidden rounded-2xl shadow-md cursor-pointer focus:outline-none bg-black/5"
              style={tileStyle}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${altPrefix} ${index + 1}`}
                className="block w-full h-auto min-h-24 transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
