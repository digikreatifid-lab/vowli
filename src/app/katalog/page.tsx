import type { Metadata } from "next";
import Link from "next/link";
import { BlogShell } from "@/app/blog/BlogShell";
import { getCatalogProducts } from "@/lib/catalog/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog tema undangan pernikahan digital | Vowli",
  description: "Pilih tema undangan pernikahan digital Vowli: minimalis, klasik, dan adat Nusantara. Draf gratis, bayar saat siap disebar.",
  alternates: { canonical: "/katalog" },
};

const idr = (n: number) => `Rp${n.toLocaleString("id-ID")}`;

export default async function KatalogPage() {
  const products = await getCatalogProducts();
  return (
    <BlogShell>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl sm:text-4xl font-bold">Katalog tema undangan</h1>
        <p className="mt-2 text-black/70 max-w-2xl">Pilih tema, isi data, dan undangan siap disebar. Draf gratis, bayar hanya saat Anda siap.</p>
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 gap-4">
          {products.map((p) => (
            <Link key={p.id} href={p.pagePath} className="group rounded-2xl overflow-hidden border border-black/10 bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.imagePath} alt={p.title} loading="lazy" className="w-full aspect-square object-cover group-hover:scale-[1.02] transition" />
              <div className="p-3">
                <div className="text-sm font-semibold leading-snug">{p.title.replace("Undangan Pernikahan Digital ", "")}</div>
                <div className="text-[11px] text-black/60 mt-0.5">{p.group} · {p.tierLabel}</div>
                <div className="text-sm font-bold mt-1">{idr(p.priceIdr)}</div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </BlogShell>
  );
}
