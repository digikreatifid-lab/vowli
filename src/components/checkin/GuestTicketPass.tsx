"use client";

import { useMemo, useState } from "react";

interface GuestTicketPassProps {
  guestName: string;
  coupleTitle: string;
  qrToken: string;
}

/**
 * Menghasilkan pola matriks visual deterministik 15x15 berbasis token UUID
 * dilengkapi 3 finder pattern sudut ala kode matriks tiket resepsionis.
 */
function buildTicketMatrix(token: string): boolean[][] {
  const size = 15;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  function stampFinder(r0: number, c0: number) {
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        const isBorder = r === 0 || r === 4 || c === 0 || c === 4;
        const isCenter = r === 2 && c === 2;
        const row = grid[r0 + r];
        if (row) row[c0 + c] = isBorder || isCenter;
      }
    }
  }

  stampFinder(0, 0);
  stampFinder(0, size - 5);
  stampFinder(size - 5, 0);

  const hex = token.replace(/[^0-9a-fA-F]/g, "");
  let bitIdx = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 6 && c < 6;
      const inTopRight = r < 6 && c >= size - 6;
      const inBottomLeft = r >= size - 6 && c < 6;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      const nibble = parseInt(hex[bitIdx % Math.max(1, hex.length)] || "a", 16);
      const row = grid[r];
      if (row) row[c] = ((nibble >> (bitIdx % 4)) & 1) === 1;
      bitIdx += 1;
    }
  }

  return grid;
}

export function GuestTicketPass({ guestName, coupleTitle, qrToken }: GuestTicketPassProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const payload = `VOWLI:${qrToken}`;
  const matrix = useMemo(() => buildTicketMatrix(qrToken), [qrToken]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed top-4 right-4 z-30 px-3.5 py-2 rounded-full bg-stone-950 text-stone-50 text-xs font-semibold shadow-lg hover:bg-stone-800 transition cursor-pointer"
      >
        Tiket Masuk QR
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tiket Masuk Meja Resepsionis"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-3xl p-6 text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">
                Tiket Buku Tamu Digital
              </div>
              <div className="font-editorial text-2xl font-semibold text-stone-950">
                {coupleTitle}
              </div>
              <div className="text-xs font-bold text-stone-800 pt-0.5">{guestName}</div>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 inline-block mx-auto">
              <svg
                viewBox="0 0 150 150"
                className="w-40 h-40 mx-auto"
                role="img"
                aria-label={payload}
              >
                <rect width="150" height="150" fill="#FFFFFF" />
                {matrix.map((row, r) =>
                  row.map((on, c) =>
                    on ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c * 10}
                        y={r * 10}
                        width={9}
                        height={9}
                        rx={1.5}
                        fill="#0F172A"
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>

            <div className="space-y-2">
              <code className="block text-[10px] font-mono-tabular bg-stone-100 rounded-lg px-2.5 py-1.5 text-stone-700 break-all">
                {payload}
              </code>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard?.writeText) {
                      void navigator.clipboard.writeText(payload);
                    }
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                  className="flex-1 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-800 cursor-pointer"
                >
                  {copied ? "Kode Disalin" : "Salin Kode"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-stone-950 text-white text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
