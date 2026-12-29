"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { LandingTheme } from "@/components/landing/home/landingThemes";
import { formatRupiah } from "@/lib/format";
import type { FeaturedPromo, PriceTable } from "@/lib/payments/priceTable";
import type { InvitationTier } from "@/types/invitation";

export type Audience = "b2c" | "wo";

interface PricingProps {
  prices: PriceTable;
  featuredPromo: FeaturedPromo | null;
  promoActive: boolean;
  onPromoChange: (on: boolean) => void;
  audience: Audience;
  onAudienceChange: (a: Audience) => void;
  theme: LandingTheme;
  goldCount: number;
  liteCount: number;
  hrefFor: (tier: InvitationTier) => string;
}

function Plan({
  name,
  price,
  strike,
  note,
  mark,
  items,
  extras,
  cta,
  href,
  main = false,
}: {
  name: string;
  price: string;
  strike?: string;
  note: string;
  mark?: string;
  items: ReadonlyArray<string>;
  extras?: ReactNode;
  cta: string;
  href: string;
  main?: boolean;
}) {
  return (
    <div className="vh-plan" data-main={main}>
      <div className="vh-plan-top">
        <h3>{name}</h3>
        {mark && <span className="vh-plan-mark">{mark}</span>}
      </div>
      <p className="vh-plan-price">
        <span>{price}</span>
        {strike && <s>{strike}</s>}
      </p>
      <p className="vh-plan-note">{note}</p>
      {extras}
      <ul>
        {items.map((it) => (
          <li key={it}>
            <Check aria-hidden="true" strokeWidth={2.5} />
            {it}
          </li>
        ))}
      </ul>
      <Link href={href} className={`vh-btn ${main ? "vh-btn-pop" : "vh-btn-line"}`}>
        {cta}
      </Link>
    </div>
  );
}

export function Pricing({
  prices,
  featuredPromo,
  promoActive,
  onPromoChange,
  audience,
  onAudienceChange,
  theme,
  goldCount,
  liteCount,
  hrefFor,
}: PricingProps) {
  const [qr, setQr] = useState(false);
  const [brand, setBrand] = useState("");
  const discount = featuredPromo && promoActive ? featuredPromo.discountIdr : 0;
  const proTotal = prices.PRO_IDR - discount + (qr ? prices.ORDER_BUMP_QR_IDR : 0);
  const mark = (tier: InvitationTier) => (theme.tier === tier ? `Termasuk ${theme.name}` : undefined);

  return (
    <section id="harga" className="vh-section">
      <div className="vh-price-head">
        <div>
          <h2 className="vh-h2">Sekali bayar, aktif 365 hari</h2>
          <p className="vh-lead">Menyusun undangan gratis. Kalian membayar saat undangan siap disebar.</p>
        </div>
        <div role="group" aria-label="Jenis pengguna" className="vh-chips">
          <button type="button" aria-pressed={audience === "b2c"} onClick={() => onAudienceChange("b2c")}>
            Calon pengantin
          </button>
          <button type="button" aria-pressed={audience === "wo"} onClick={() => onAudienceChange("wo")}>
            Wedding Organizer
          </button>
        </div>
      </div>

      {audience === "b2c" ? (
        <div className="vh-plans">
          <Plan
            name="Lite"
            mark={mark("lite")}
            price={formatRupiah(prices.LITE_IDR)}
            note="Rapi dan hemat untuk mengabari seluruh kerabat."
            items={[
              `${liteCount} tema Lite, dengan penanda kecil Vowli`,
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
            mark={mark("pro")}
            price={formatRupiah(proTotal)}
            strike={discount > 0 && !qr ? formatRupiah(prices.PRO_IDR) : undefined}
            note="Semua tema Lite, Pro, dan Minimalist, tanpa penanda Vowli."
            extras={
              <div className="vh-extras">
                {featuredPromo && (
                  <label>
                    <input type="checkbox" checked={promoActive} onChange={(e) => onPromoChange(e.target.checked)} />
                    <span>
                      Pakai kode <strong>{featuredPromo.code}</strong>, hemat {formatRupiah(featuredPromo.discountIdr)}
                    </span>
                  </label>
                )}
                <label>
                  <input type="checkbox" checked={qr} onChange={(e) => setQr(e.target.checked)} />
                  <span>Tambah QR check-in meja tamu, {formatRupiah(prices.ORDER_BUMP_QR_IDR)}</span>
                </label>
              </div>
            }
            items={[
              "Buku tamu dan RSVP, bisa diunduh sebagai CSV",
              "15 foto dan video YouTube",
              "Unggah musik MP3 sendiri",
              "Pesan WhatsApp dengan 4 gaya bahasa",
            ]}
            cta="Coba tema Pro gratis"
            href={hrefFor("pro")}
          />
          <Plan
            name="Gold"
            mark={mark("gold")}
            price={formatRupiah(prices.GOLD_IDR)}
            note={`Semua isi Pro, ditambah ${goldCount} tema adat Nusantara.`}
            items={[
              "Tema Jawa, Betawi, Minang, Batak, Bali, Sunda, dan lainnya",
              "Kelopak melayang dan kilau emas khas tiap daerah",
              "Tanpa penanda Vowli",
            ]}
            cta="Coba tema adat gratis"
            href={hrefFor("gold")}
          />
        </div>
      ) : (
        <div className="vh-plans vh-plans-wo">
          <Plan
            name="10 klien"
            price={formatRupiah(prices.WO_QUOTA_10_IDR)}
            note={`${formatRupiah(Math.round(prices.WO_QUOTA_10_IDR / 10))} untuk tiap pasangan.`}
            items={[
              "Nama, logo, dan WhatsApp Anda di setiap undangan",
              "Aktifkan undangan klien dengan satu klik",
              "Jadwal semua klien dalam satu dasbor",
            ]}
            cta="Buka panel partner"
            href="/reseller"
          />
          <Plan
            main
            name="25 klien"
            price={formatRupiah(prices.WO_QUOTA_25_IDR)}
            note={`${formatRupiah(Math.round(prices.WO_QUOTA_25_IDR / 25))} untuk tiap pasangan, paling hemat.`}
            items={[
              "Semua isi paket 10 klien",
              "Boleh memakai semua tema, termasuk tema adat Gold",
              "Riwayat pemakaian kuota tercatat otomatis",
              `Perpanjangan tahunan mulai ${formatRupiah(prices.RENEW_LITE_IDR)}`,
            ]}
            cta="Ambil paket 25 klien"
            href="/reseller"
          />
          <div className="vh-brand">
            <label className="vh-label" htmlFor="vh-brand">
              Tulis nama WO Anda
            </label>
            <input id="vh-brand" className="vh-input" value={brand} maxLength={40} placeholder="Contoh: Kirana Wedding" onChange={(e) => setBrand(e.target.value)} />
            <p className="vh-note">Begini penutup undangan klien Anda:</p>
            <div className="vh-brand-foot">
              Diselenggarakan bersama <strong>{brand.trim() || "Nama WO Anda"}</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
