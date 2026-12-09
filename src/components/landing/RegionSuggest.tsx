"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const TARGETS: Record<string, { href: string; text: string; cta: string }> = {
  MY: { href: "/my", text: "Anda di Malaysia? Lihat Vowli untuk Malaysia (Bahasa Melayu, harga RM).", cta: "Buka" },
  SG: { href: "/sg", text: "Visiting from Singapore? See Vowli for Singapore (English, S$ pricing).", cta: "Open" },
  AE: { href: "/ae", text: "هل تزور من الإمارات؟ شاهد Vowli للإمارات (بالعربية وبالدرهم).", cta: "افتح" },
  GB: { href: "/en", text: "Visiting from the UK? See Vowli in English with £ pricing.", cta: "Open" },
  US: { href: "/us", text: "Visiting from the US? See Vowli in English with $ pricing.", cta: "Open" },
};

const KEY = "vowli_region_suggest_dismissed";

/** Saran halaman negara berdasarkan lokasi pengunjung. Tidak mengalihkan otomatis; bisa ditutup. */
export function RegionSuggest() {
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
    } catch {
      /* abaikan */
    }
    let alive = true;
    fetch("/api/geo", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { country?: string | null }) => {
        if (alive && j.country && TARGETS[j.country]) setCode(j.country);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!code) return null;
  const t = TARGETS[code]!;
  return (
    <div role="region" aria-label="Region" className="fixed top-0 inset-x-0 z-[60] bg-vowli-ink text-white text-xs sm:text-sm">
      <div className="mx-auto max-w-[1100px] px-4 py-2 flex items-center justify-center gap-3 flex-wrap">
        <span>{t.text}</span>
        <Link href={t.href} className="font-semibold underline underline-offset-2">
          {t.cta}
        </Link>
        <button
          type="button"
          aria-label="Close"
          onClick={() => {
            try {
              localStorage.setItem(KEY, "1");
            } catch {
              /* abaikan */
            }
            setCode(null);
          }}
          className="ml-1 h-6 w-6 grid place-items-center rounded-full hover:bg-white/15 cursor-pointer"
        >
          ×
        </button>
      </div>
    </div>
  );
}
