import Link from "next/link";
import type { ReactNode } from "react";
import { VowliMark } from "@/components/brand/VowliLogo";

/**
 * Bilah atas Studio (dashboard, reseller, admin): tinggi 56px, sticky,
 * logo + judul halaman di kiri, aksi di kanan. Presentasi murni.
 */
export function StudioTopBar({
  title,
  subtitle,
  back,
  actions,
  maxWidth = "max-w-6xl",
}: {
  title: string;
  subtitle?: string;
  back?: { href: string; label: string };
  actions?: ReactNode;
  maxWidth?: string;
}) {
  return (
    <header className="sticky top-0 z-30 h-14 bg-white border-b border-vowli-line">
      <div className={`${maxWidth} mx-auto h-full px-4 flex items-center justify-between gap-3`}>
        <div className="flex items-center gap-3 min-w-0">
          {back ? (
            <Link
              href={back.href}
              className="h-9 px-3 inline-flex items-center rounded-control border border-vowli-line text-sm font-semibold text-vowli-ink hover:bg-vowli-canvas transition-colors duration-150 shrink-0"
            >
              {back.label}
            </Link>
          ) : (
            <Link href="/" aria-label="Vowli, beranda" className="shrink-0">
              <VowliMark size={34} />
            </Link>
          )}
          <div className={`min-w-0 leading-tight ${back ? "" : "hidden sm:block"}`}>
            <div className="text-sm font-bold truncate">{title}</div>
            {subtitle && <div className="text-xs text-vowli-muted truncate">{subtitle}</div>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      </div>
    </header>
  );
}

export const STUDIO_BTN_PRIMARY =
  "inline-flex items-center justify-center h-11 px-5 rounded-control bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] disabled:opacity-50 transition-colors duration-150 cursor-pointer";
export const STUDIO_BTN_SECONDARY =
  "inline-flex items-center justify-center h-11 px-5 rounded-control border border-vowli-line bg-white text-vowli-ink text-sm font-semibold hover:border-vowli-ink disabled:opacity-50 transition-colors duration-150 cursor-pointer";
export const STUDIO_BTN_GOLD =
  "inline-flex items-center justify-center h-11 px-5 rounded-control bg-vowli-gold text-white text-sm font-bold hover:bg-[#a98649] disabled:opacity-50 transition-colors duration-150 cursor-pointer";
export const STUDIO_INPUT =
  "w-full h-11 rounded-field border border-vowli-line bg-white px-3 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15";
