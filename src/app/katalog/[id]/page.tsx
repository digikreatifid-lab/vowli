import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogShell } from "@/app/blog/BlogShell";
import { getCatalogProduct } from "@/lib/catalog/products";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { ProductActions } from "./ProductActions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ voucher?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await getCatalogProduct(id);
  if (!p) return { title: "Produk tidak ditemukan", robots: { index: false } };
  return {
    title: `${p.title} | Vowli`,
    description: p.description.slice(0, 200),
    alternates: { canonical: p.pagePath },
    openGraph: { title: p.title, description: p.description.slice(0, 200), images: [p.imagePath], url: p.pagePath },
  };
}

const idr = (n: number) => `Rp${n.toLocaleString("id-ID")}`;

export default async function KatalogProdukPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { voucher } = await searchParams;
  const p = await getCatalogProduct(id);
  if (!p) notFound();

  const wa = getAdminWhatsappNumber();
  const waUrl = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(`Halo Vowli, saya tertarik dengan tema ${p.title.replace("Undangan Pernikahan Digital ", "")}. Boleh tanya dulu?`)}`
    : null;

  return (
    <BlogShell>
      <main className="mx-auto max-w-5xl px-4 py-8 grid gap-8 md:grid-cols-2">
        <div className="self-start rounded-3xl overflow-hidden border border-black/10 bg-white shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.imagePath} alt={p.title} className="w-full aspect-square object-cover" />
        </div>
        <div className="space-y-5">
          <Link href="/katalog" className="text-xs text-black/60 underline">← Semua tema</Link>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/5">{p.group} · Paket {p.tierLabel}</span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold">{p.title}</h1>
            <p className="mt-3 text-sm text-black/70 leading-relaxed">{p.description}</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-4">
            <div className="text-xs text-black/60">Harga aktivasi paket {p.tierLabel} (aktif 1 tahun)</div>
            <div className="text-3xl font-bold mt-1">{idr(p.priceIdr)}</div>
            <ul className="mt-3 text-xs text-black/70 space-y-1 list-disc pl-4">
              <li>Draf gratis dulu, bayar hanya saat siap disebar</li>
              <li>Link undangan dibagikan lewat WhatsApp</li>
              <li>Galeri foto, musik, countdown, dan amplop digital</li>
              {p.tier !== "lite" && <li>Buku tamu &amp; RSVP, termasuk voice note tamu</li>}
            </ul>
          </div>
          <ProductActions id={p.id} name={p.title} priceIdr={p.priceIdr} voucher={voucher} whatsappUrl={waUrl} />
          <Link href={`/citra-dimas?theme=${encodeURIComponent(p.id)}&to=Keluarga+Besar+Hendra`} className="inline-block text-sm underline">
            Lihat contoh undangan dengan tema ini
          </Link>
        </div>
      </main>
    </BlogShell>
  );
}
