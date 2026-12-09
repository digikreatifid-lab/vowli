"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatRupiah } from "@/lib/format";
import { formatIntlAmount, type IntlCurrency } from "@/lib/payments/intlPrices";

function amountLabel(tx: { gross_amount: number; currency?: string }): string {
  const c = (tx.currency ?? "IDR").toLowerCase();
  return c === "idr" ? formatRupiah(tx.gross_amount) : formatIntlAmount(tx.gross_amount, c as IntlCurrency);
}
import { isManualPaymentMode } from "@/lib/payments/mode";
import { trackPixelOnce } from "@/lib/analytics/metaPixel";

interface CheckoutFinishClientProps {
  gatewayRef: string | null;
}

interface PolledTransaction {
  id: string;
  gateway_ref: string;
  currency?: string;
  item_type: string;
  invitation_id: string | null;
  gross_amount: number;
  status: "pending" | "paid" | "failed" | "expired" | "refunded";
}

export function CheckoutFinishClient({ gatewayRef }: CheckoutFinishClientProps) {
  const [tx, setTx] = useState<PolledTransaction | null>(null);
  const [loading, setLoading] = useState(Boolean(gatewayRef));

  useEffect(() => {
    if (tx?.status === "paid") {
      trackPixelOnce("Purchase", tx.gateway_ref, {
        value: tx.currency && tx.currency !== "IDR" ? tx.gross_amount / 100 : tx.gross_amount,
        currency: tx.currency ?? "IDR",
        content_name: tx.item_type,
      });
    }
  }, [tx]);

  useEffect(() => {
    if (!gatewayRef) return;
    let active = true;
    let attempts = 0;

    async function poll() {
      if (!gatewayRef || !active) return;
      attempts += 1;
      try {
        const res = await fetch(
          `/api/checkout/status?ref=${encodeURIComponent(gatewayRef)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = (await res.json()) as { transaction?: PolledTransaction };
          if (data.transaction && active) {
            setTx(data.transaction);
            setLoading(false);
            if (data.transaction.status !== "pending" || attempts >= 20) {
              return;
            }
          }
        } else {
          setLoading(false);
          return;
        }
      } catch {
        setLoading(false);
        return;
      }

      if (active && attempts < 20) {
        window.setTimeout(() => void poll(), 2500);
      }
    }

    void poll();
    return () => {
      active = false;
    };
  }, [gatewayRef]);

  return (
    <main className="min-h-screen bg-[#F4F6F9] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-xs">
        <div className="text-[11px] font-mono-tabular text-slate-400">
          {gatewayRef || "STATUS PEMBAYARAN"}
        </div>

        {loading && !tx ? (
          <>
            <h1 className="text-lg font-bold text-slate-900">Memeriksa Konfirmasi Pembayaran...</h1>
            <p className="text-xs text-slate-500">
              Menunggu notifikasi webhook otomatis dari penyedia QRIS / Virtual Account.
            </p>
          </>
        ) : tx?.status === "paid" ? (
          <>
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              Pembayaran Terverifikasi
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              Paket Aktif · {amountLabel(tx)}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Undangan atau saldo kuota WO Anda telah diaktifkan secara otomatis. Generator Pesan
              WhatsApp dan Buku Tamu kini terbuka penuh.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              {tx.invitation_id ? (
                <Link
                  href={`/builder/${encodeURIComponent(tx.invitation_id)}?tab=8`}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Mulai Sebar WA (Tab 8)
                </Link>
              ) : (
                <Link
                  href="/reseller"
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Buka Portal WO
                </Link>
              )}
              <Link
                href="/dashboard"
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Dashboard
              </Link>
            </div>
          </>
        ) : (
          <>
            <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
              {tx?.status === "expired"
                ? "Invoice Kedaluwarsa"
                : isManualPaymentMode()
                  ? "Menunggu Konfirmasi Admin"
                  : "Menunggu Pembayaran"}
            </span>
            <h1 className="text-lg font-bold text-slate-900">
              {tx ? `Total Tagihan ${amountLabel(tx)}` : "Menunggu Penyelesaian QRIS"}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isManualPaymentMode()
                ? "Admin akan memeriksa bukti pembayaran yang Anda kirim lewat WhatsApp. Undangan aktif setelah dikonfirmasi, biasanya dalam beberapa jam pada jam kerja."
                : "Begitu pembayaran QRIS atau Virtual Account berhasil, sistem mengaktifkan undangan secara otomatis dalam hitungan detik."}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              {isManualPaymentMode() && gatewayRef && tx?.status !== "expired" && (
                <Link
                  href={`/checkout/manual/${encodeURIComponent(gatewayRef)}`}
                  className="inline-block px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Lihat QRIS & Konfirmasi WA
                </Link>
              )}
              <Link
                href="/dashboard"
                className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Kembali ke Dashboard
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
