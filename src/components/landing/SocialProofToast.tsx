"use client";

import { useEffect, useState } from "react";

type Lang = "id" | "ms" | "en" | "ar";
interface Item { name: string; tier: "lite" | "pro"; paidAt: string }

const TXT: Record<Lang, { bought: (n: string, tier: string) => string; today: string; hours: (h: number) => string; days: (d: number) => string }> = {
  id: {
    bought: (n, t) => `${n} baru saja membeli undangan digital ${t}!`,
    today: "Baru saja", hours: (h) => `${h} jam lalu`, days: (d) => `${d} hari lalu`,
  },
  ms: {
    bought: (n, t) => `${n} baru sahaja membeli kad digital ${t}!`,
    today: "Baru sahaja", hours: (h) => `${h} jam lalu`, days: (d) => `${d} hari lalu`,
  },
  en: {
    bought: (n, t) => `${n} just bought a ${t} digital invitation!`,
    today: "Just now", hours: (h) => `${h}h ago`, days: (d) => `${d}d ago`,
  },
  ar: {
    bought: (n, t) => `اشترى ${n} للتو دعوة رقمية ${t}!`,
    today: "الآن", hours: (h) => `قبل ${h} ساعة`, days: (d) => `قبل ${d} يوم`,
  },
};

function ago(iso: string, L: (typeof TXT)[Lang]): string {
  const mins = Math.max(0, (Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return L.today;
  if (mins < 60 * 24) return L.hours(Math.floor(mins / 60));
  return L.days(Math.floor(mins / 1440));
}

/** Notifikasi pembelian nyata di pojok kiri bawah. Tidak tampil bila belum ada pembelian. */
export function SocialProofToast({ lang }: { lang: Lang }) {
  const [items, setItems] = useState<Item[]>([]);
  const [idx, setIdx] = useState(-1);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("vowli_sp_closed") === "1") {
      setClosed(true);
      return;
    }
    let alive = true;
    fetch("/api/social-proof")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: Item[] }) => alive && setItems(d.items ?? []))
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (closed || items.length === 0) return;
    let step = 0;
    let hideT: ReturnType<typeof setTimeout>;
    const show = () => {
      setIdx(step % items.length);
      step += 1;
      hideT = setTimeout(() => setIdx(-1), 6000);
    };
    const first = setTimeout(show, 7000);
    const loop = setInterval(show, 22000);
    return () => { clearTimeout(first); clearInterval(loop); clearTimeout(hideT); };
  }, [items, closed]);

  if (closed || idx < 0 || !items[idx]) return null;
  const it = items[idx]!;
  const L = TXT[lang];
  const tier = it.tier === "pro" ? "Pro" : "Lite";

  return (
    <div
      role="status"
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="vk-toast fixed bottom-4 left-4 z-40 max-w-[300px] rounded-control bg-white border border-vowli-border shadow-lg px-4 py-3 flex items-start gap-3"
    >
      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white text-xs">✓</span>
      <div className="text-sm leading-snug text-vowli-ink">
        <div className="font-medium">{L.bought(it.name, tier)}</div>
        <div className="text-xs text-vowli-muted mt-0.5">{ago(it.paidAt, L)}</div>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={() => { sessionStorage.setItem("vowli_sp_closed", "1"); setClosed(true); }}
        className="text-vowli-muted hover:text-vowli-ink text-sm leading-none cursor-pointer"
      >
        ×
      </button>
    </div>
  );
}
