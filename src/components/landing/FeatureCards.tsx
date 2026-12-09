"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type FeatureIcon = "envelope" | "chat" | "book" | "gift" | "music" | "refresh" | "calendar" | "link" | "clock";

const PATHS: Record<FeatureIcon, ReactNode> = {
  envelope: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></>),
  chat: (<><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></>),
  book: (<><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M9 8h6M9 11.5h6" /></>),
  gift: (<><rect x="4" y="9" width="16" height="11" rx="1.5" /><path d="M3 9h18M12 9v11M12 9c-2 0-4-.7-4-2.4S9.5 4 12 9zm0 0c2 0 4-.7 4-2.4S14.5 4 12 9z" /></>),
  music: (<><path d="M9 18V6l10-2v12" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="16" r="2" /></>),
  refresh: (<><path d="M20 11a8 8 0 0 0-14-4.5L4 9" /><path d="M4 4v5h5M4 13a8 8 0 0 0 14 4.5L20 15" /><path d="M20 20v-5h-5" /></>),
  calendar: (<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>),
  link: (<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>),
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
};

function Icon({ name }: { name: FeatureIcon }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}

export interface FeatureCardItem { title: string; body?: string; icon: FeatureIcon }

/** Kartu fitur minimalis: ikon garis emas, hover halus, muncul bertahap saat di-scroll. */
export function FeatureCards({ items }: { items: ReadonlyArray<FeatureCardItem> }) {
  const ref = useRef<HTMLUListElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <ul ref={ref} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-10">
      {items.map((f, i) => (
        <li
          key={f.title}
          style={{ transitionDelay: `${i * 70}ms` }}
          className={`group relative rounded-card border border-vowli-border bg-vowli-ivory/60 p-6 transition-all duration-500 hover:-translate-y-0.5 hover:border-vowli-gold/60 hover:shadow-md ${
            seen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white border border-vowli-gold/40 text-vowli-gold-deep transition-colors duration-300 group-hover:bg-vowli-gold group-hover:text-white">
            <Icon name={f.icon} />
          </span>
          <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
          {f.body && <p className="text-sm text-vowli-muted leading-relaxed mt-1.5 max-w-md">{f.body}</p>}
          <span aria-hidden className="absolute bottom-0 left-6 right-6 h-px origin-left scale-x-0 bg-vowli-gold/60 transition-transform duration-500 group-hover:scale-x-100" />
        </li>
      ))}
    </ul>
  );
}
