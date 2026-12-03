import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyValueButton } from "@/app/checkout/manual/[ref]/CopyValueButton";
import { PixelLink } from "@/components/analytics/PixelLink";
import { formatRupiah } from "@/lib/format";
import {
  buildManualPaymentWhatsappUrl,
  isManualPaymentMode,
  MANUAL_INVOICE_TTL_HOURS,
  MANUAL_QRIS_IMAGE_PATH,
} from "@/lib/payments/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Pembayaran QRIS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ITEM_LABELS: Record<string, string> = {
  lite: "Paket Lite (1 tahun)",
  pro: "Paket Pro (1 tahun)",
  gold: "Paket Gold Adat (1 tahun)",
  renew_1y: "Perpanjangan 1 tahun",
  quota_10: "Kuota WO 10 undangan",
  quota_25: "Kuota WO 25 undangan",
};

interface ManualTx {
  gateway_ref: string;
  item_type: string;
  gross_amount: number;
  status: string;
  expires_at: string;
  unique_code: number;
}

function readUniqueCode(addons: unknown): number {
  if (typeof addons !== "object" || addons === null || Array.isArray(addons)) return 0;
  const raw = (addons as Record<string, unknown>).unique_code;
  return typeof raw === "number" && Number.isInteger(raw) && raw > 0 ? raw : 0;
}

function formatWib(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default async function ManualCheckoutPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  if (!isManualPaymentMode()) {
    notFound();
  }

  const { ref } = await params;
  let tx: ManualTx | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      redirect(`/login?next=${encodeURIComponent(`/checkout/manual/${ref}`)}`);
    }
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("transactions")
      .select("gateway_ref, item_type, gross_amount, status, expires_at, user_id, addons_json")
      .eq("gateway_ref", ref)
      .maybeSingle();
    if (!data || data.user_id !== user.id) {
      notFound();
    }
    tx = {
      gateway_ref: data.gateway_ref,
      item_type: data.item_type,
      gross_amount: data.gross_amount,
      status: data.status,
      expires_at: data.expires_at,
      unique_code: readUniqueCode(data.addons_json),
    };
  } else {
    // Mode lokal tanpa database: contoh tampilan untuk pratinjau.
    tx = {
      gateway_ref: ref,
      item_type: "pro",
      gross_amount: 99_127,
      status: "pending",
      expires_at: new Date(Date.now() + MANUAL_INVOICE_TTL_HOURS * 3_600_000).toISOString(),
      unique_code: 127,
    };
  }

  const amountLabel = formatRupiah(tx.gross_amount);
  const amountDigits = String(tx.gross_amount);
  // Pisahkan 3 digit terakhir (kode unik) agar terlihat jelas.
  const amountMain = tx.unique_code > 0 ? amountLabel.slice(0, -3) : amountLabel;
  const amountTail = tx.unique_code > 0 ? amountLabel.slice(-3) : "";
  const itemLabel = ITEM_LABELS[tx.item_type] ?? tx.item_type;
  const waUrl = buildManualPaymentWhatsappUrl({
    gatewayRef: tx.gateway_ref,
    grossAmountLabel: amountLabel,
    itemLabel,
  });
  const hasQrisImage = fs.existsSync(
    path.join(process.cwd(), "public", MANUAL_QRIS_IMAGE_PATH.replace(/^\//, "")),
  );
  const isPaid = tx.status === "paid";
  const isClosed = tx.status === "failed" || tx.status === "refunded";

  return (
    <main className="min-h-screen bg-[#F4F6F9] flex items-start sm:items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="text-center space-y-1">
          <h1 className="text-lg font-bold text-slate-900">
            {isPaid ? "Pembayaran sudah diterima" : "Bayar dengan QRIS"}
          </h1>
          <p className="text-xs text-slate-500">{itemLabel}</p>
        </div>

        <div className="rounded-2xl bg-slate-900 text-white p-4 text-center space-y-1">
          <div className="text-[11px] text-slate-300">Total yang harus dibayar</div>
          <div className="text-3xl font-bold tabular-nums">
            {amountMain}
            {amountTail && <span className="text-amber-300">{amountTail}</span>}
          </div>
          {!isPaid && (
            <div className="flex justify-center pt-1">
              <CopyValueButton value={amountDigits} label="nominal" />
            </div>
          )}
          {tx.unique_code > 0 && !isPaid && (
            <div className="text-[11px] text-amber-200 pt-1">
              3 angka terakhir ({String(tx.unique_code).padStart(3, "0")}) adalah kode unik pesanan
              Anda. Mohon transfer persis sampai digit terakhir.
            </div>
          )}
          <div className="text-[11px] text-slate-300 pt-1 flex items-center justify-center gap-2 flex-wrap">
            <span>
              Kode pesanan{" "}
              <span className="font-mono-tabular font-semibold text-white">{tx.gateway_ref}</span>
            </span>
            {!isPaid && <CopyValueButton value={tx.gateway_ref} label="kode" />}
          </div>
        </div>

        {isPaid ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-slate-700">
              Terima kasih! Undangan atau kuota Anda sudah aktif.
            </p>
            <Link
              href="/dashboard"
              className="block w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
            >
              Buka Dashboard
            </Link>
          </div>
        ) : isClosed ? (
          <p className="text-sm text-center text-slate-700">
            Pesanan ini sudah ditutup. Silakan buat pesanan baru dari dashboard.
          </p>
        ) : (
          <>
            <div className="flex justify-center">
              {hasQrisImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={MANUAL_QRIS_IMAGE_PATH}
                  alt="Kode QRIS pembayaran Vowli"
                  className="w-full max-w-[300px] rounded-xl border border-slate-200"
                />
              ) : (
                <div className="w-full rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 text-center">
                  Gambar QRIS belum dipasang. Admin: simpan QRIS Anda sebagai
                  <span className="font-mono"> public{MANUAL_QRIS_IMAGE_PATH.replace(/\//g, "\\")}</span>.
                </div>
              )}
            </div>

            <ol className="space-y-2 text-xs text-slate-700 list-decimal pl-5">
              <li>Buka aplikasi m-banking atau e-wallet (GoPay, OVO, DANA, ShopeePay, dan lainnya).</li>
              <li>
                Scan QRIS di atas, lalu masukkan nominal <b>tepat {amountLabel}</b> (termasuk kode
                unik di 3 angka terakhir). Tekan &quot;Salin nominal&quot; agar tidak salah ketik.
              </li>
              <li>Simpan bukti pembayaran (screenshot).</li>
              <li>
                Tekan tombol di bawah untuk konfirmasi lewat WhatsApp dan kirim buktinya. Undangan
                aktif setelah admin memeriksa pembayaran.
              </li>
            </ol>

            {waUrl ? (
              <PixelLink
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                pixelEvent="Lead"
                pixelParams={{ value: tx.gross_amount, currency: "IDR", content_name: tx.item_type }}
                className="block w-full py-3 rounded-xl bg-[#25D366] text-white text-sm font-bold text-center hover:brightness-95"
              >
                Konfirmasi via WhatsApp
              </PixelLink>
            ) : (
              <div className="text-xs text-center text-amber-900 bg-amber-50 rounded-xl p-3">
                Nomor WhatsApp admin belum diatur (NEXT_PUBLIC_ADMIN_WHATSAPP).
              </div>
            )}

            <Link
              href={`/checkout/finish?ref=${encodeURIComponent(tx.gateway_ref)}`}
              className="block w-full py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold text-center"
            >
              Saya sudah konfirmasi, cek status
            </Link>

            <p className="text-[11px] text-center text-slate-500">
              Mohon bayar sebelum {formatWib(tx.expires_at)} WIB.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
