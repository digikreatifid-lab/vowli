import Link from "next/link";
import type { ReactNode } from "react";

/** Kerangka ringan untuk halaman blog: header dan footer sederhana yang mengikuti gaya Vowli. */
export function BlogShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#1b1b1b]">
      <header className="border-b border-black/10 bg-white/70 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-bold tracking-wide text-lg">Vowli</Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/blog" className="font-semibold">Blog</Link>
            <Link href="/mulai" className="px-3 py-1.5 rounded-full bg-[#1b1b1b] text-white text-xs font-semibold">Buat undangan</Link>
          </nav>
        </div>
      </header>
      {children}
      <footer className="mt-16 border-t border-black/10 py-8 text-center text-xs text-black/60">
        © Vowli · <Link href="/" className="underline">vowli.art</Link>
        <span className="mx-2">·</span><Link href="/syarat-ketentuan" className="underline">Syarat &amp; Ketentuan</Link>
        <span className="mx-2">·</span><Link href="/kebijakan-privasi" className="underline">Kebijakan Privasi</Link>
        <span className="mx-2">·</span><Link href="/kebijakan-pengembalian" className="underline">Pengembalian Dana</Link>
      </footer>
    </div>
  );
}
