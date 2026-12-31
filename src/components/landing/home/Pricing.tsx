import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import type { FeaturedPromo, PriceTable } from "@/lib/payments/priceTable";
import type { InvitationTier } from "@/types/invitation";

interface PricingProps {
  prices: PriceTable;
  featuredPromo: FeaturedPromo | null;
  themeCount: number;
  goldCount: number;
  liteCount: number;
  hrefFor: (tier: InvitationTier) => string;
  woOpen: boolean;
  onWoToggle: (open: boolean) => void;
}

function Plan({
  name,
  price,
  strike,
  note,
  items,
  cta,
  href,
  main = false,
}: {
  name: string;
  price: string;
  strike?: string;
  note: string;
  items: ReadonlyArray<string>;
  cta: string;
  href: string;
  main?: boolean;
}) {
  return (
    <div className="vk-plan" data-main={main}>
      <h3>{name}</h3>
      <p className="vk-plan-price">
        <span>{price}</span>
        {strike && (
          <s>
            <span className="sr-only">Harga biasa </span>
            {strike}
          </s>
        )}
      </p>
      <p className="vk-plan-note">{note}</p>
      <ul>
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
      <Link href={href} className={`vk-btn ${main ? "vk-btn-white" : "vk-btn-line"}`}>
        {cta}
      </Link>
    </div>
  );
}

export function Pricing({ prices, featuredPromo, themeCount, goldCount, liteCount, hrefFor, woOpen, onWoToggle }: PricingProps) {
  const discount = featuredPromo?.discountIdr ?? 0;
  return (
    <section id="harga" className="vk-price">
      <div className="vk-section">
        <h2 className="vk-h2">Sekali bayar, aktif setahun penuh</h2>
        <p className="vk-lead">Menyusun undangan gratis. Kalian membayar lewat QRIS saat undangan siap disebar.</p>
        <div className="vk-plans">
          <Plan
            name="Lite"
            price={formatRupiah(prices.LITE_IDR)}
            note="Rapi dan hemat untuk mengabari seluruh kerabat."
            items={[
              `${liteCount} tema Klasik, dengan penanda kecil Vowli`,
              "Galeri sampai 15 foto",
              "Musik dari tautan YouTube",
              "Pesan WhatsApp untuk tiap tamu",
            ]}
            cta="Coba tema Lite gratis"
            href={hrefFor("lite")}
          />
          <Plan
            main
            name="Pro"
            price={formatRupiah(prices.PRO_IDR - discount)}
            strike={discount > 0 ? formatRupiah(prices.PRO_IDR) : undefined}
            note={
              featuredPromo && discount > 0
                ? `Dengan kode ${featuredPromo.code} yang terpasang otomatis.`
                : "Lengkap dengan buku tamu, tanpa penanda Vowli."
            }
            items={[
              `${themeCount - goldCount} tema Klasik, Bunga, dan Minimalis, tanpa penanda Vowli`,
              "Buku tamu dan daftar hadir, bisa diunduh",
              "15 foto, video YouTube, dan musik MP3 sendiri",
              "Pesan WhatsApp dengan 4 gaya bahasa",
            ]}
            cta="Coba tema Pro gratis"
            href={hrefFor("pro")}
          />
          <Plan
            name="Gold"
            price={formatRupiah(prices.GOLD_IDR)}
            note={`Semua isi Pro, ditambah ${goldCount} tema adat Nusantara.`}
            items={[
              "Jawa, Betawi, Minang, Batak, Bali, Sunda, dan lainnya",
              "Kelopak melayang dan kilau emas khas tiap daerah",
              "Tanpa penanda Vowli",
            ]}
            cta="Coba tema adat gratis"
            href={hrefFor("gold")}
          />
        </div>
        <p className="vk-plan-extra">
          Butuh QR check-in di meja tamu? Tambah {formatRupiah(prices.ORDER_BUMP_QR_IDR)}, dipilih saat membayar.
        </p>

        <details id="wo" className="vk-wo" open={woOpen} onToggle={(e) => onWoToggle(e.currentTarget.open)}>
          <summary>
            Paket untuk Wedding Organizer
            <Plus />
          </summary>
          <p>Nama, logo, dan WhatsApp Anda tampil di setiap undangan klien.</p>
          <div className="vk-plans">
            <Plan
              name="10 klien"
              price={formatRupiah(prices.WO_QUOTA_10_IDR)}
              note={`${formatRupiah(Math.round(prices.WO_QUOTA_10_IDR / 10))} untuk tiap pasangan.`}
              items={["Aktifkan undangan klien dengan satu klik", "Jadwal semua klien dalam satu dasbor"]}
              cta="Buka panel partner"
              href="/reseller"
            />
            <Plan
              name="25 klien"
              price={formatRupiah(prices.WO_QUOTA_25_IDR)}
              note={`${formatRupiah(Math.round(prices.WO_QUOTA_25_IDR / 25))} untuk tiap pasangan.`}
              items={["Semua isi paket 10 klien", "Boleh memakai semua tema, termasuk tema adat Gold", "Riwayat pemakaian kuota tercatat otomatis"]}
              cta="Ambil paket 25 klien"
              href="/reseller"
            />
          </div>
        </details>
      </div>
    </section>
  );
}

/** Tanda tambah yang berputar menjadi silang saat daftar terbuka. */
export function Plus() {
  return (
    <svg className="vk-plus" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
      <path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
