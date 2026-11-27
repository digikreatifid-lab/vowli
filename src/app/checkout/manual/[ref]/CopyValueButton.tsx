"use client";

import { useState } from "react";

/** Tombol kecil untuk menyalin angka/kode ke clipboard di halaman bayar QRIS. */
export function CopyValueButton({
  value,
  label,
  tone = "dark",
}: {
  value: string;
  label: string;
  tone?: "dark" | "light";
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const base =
    "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer";
  const toneClass =
    tone === "dark"
      ? "bg-white/15 text-white hover:bg-white/25"
      : "bg-slate-100 text-slate-800 hover:bg-slate-200";

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={`Salin ${label}`}
      className={`${base} ${toneClass}`}
    >
      {copied ? "Tersalin ✓" : `Salin ${label}`}
    </button>
  );
}
