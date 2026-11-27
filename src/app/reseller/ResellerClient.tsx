"use client";

import { isManualPaymentMode } from "@/lib/payments/mode";
import Link from "next/link";
import { useState } from "react";
import { PRICING } from "@/lib/constants";
import { DEFAULT_PRICE_TABLE, type PriceTable } from "@/lib/payments/priceTable";
import { formatIndonesianDateLong, formatRupiah } from "@/lib/format";
import { compressImageToWebP } from "@/lib/media/compress";
import type { PaymentMethodCode } from "@/types/invitation";

export interface QuotaLedgerViewItem {
  id: string;
  delta: number;
  balance_after: number;
  reason: string;
  note: string | null;
  created_at: string;
}

interface ResellerClientProps {
  mode: "cloud" | "local";
  r2Configured: boolean;
  initialBrandName: string;
  initialWaNumber: string;
  initialLogoUrl: string | null;
  initialQuotaBalance: number;
  initialQuotaExpiresAt: string | null;
  initialLedgers: QuotaLedgerViewItem[];
  prices?: PriceTable;
}

export function ResellerClient({
  mode,
  r2Configured,
  initialBrandName,
  initialWaNumber,
  initialLogoUrl,
  initialQuotaBalance,
  initialQuotaExpiresAt,
  initialLedgers,
  prices = DEFAULT_PRICE_TABLE,
}: ResellerClientProps) {
  const [brandName, setBrandName] = useState(initialBrandName || "Aurelia Wedding Planner");
  const [waNumber, setWaNumber] = useState(initialWaNumber || "@aurelia.wedding");
  const [logoUrl, setLogoUrl] = useState<string | null>(initialLogoUrl);

  const [quotaBalance, setQuotaBalance] = useState(initialQuotaBalance);
  const [quotaExpiresAt, setQuotaExpiresAt] = useState<string | null>(initialQuotaExpiresAt);
  const [ledgers, setLedgers] = useState<QuotaLedgerViewItem[]>(initialLedgers);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>("qris");
  const [savingBrand, setSavingBrand] = useState(false);
  const [buyingPack, setBuyingPack] = useState<"quota_10" | "quota_25" | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function showNotice(msg: string) {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  }

  async function handleUploadLogo(file: File | undefined) {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const compressed = await compressImageToWebP(file);
      if (mode === "local" || !r2Configured) {
        const blobUrl = URL.createObjectURL(compressed.blob);
        setLogoUrl(blobUrl);
        showNotice("Logo WO siap dipakai (pratinjau lokal)");
        return;
      }

      const presignRes = await fetch("/api/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "reseller_logo",
          content_type: compressed.contentType,
          byte_size: compressed.byteSize,
        }),
      });

      const presignJson = (await presignRes.json()) as {
        uploadUrl?: string;
        publicUrl?: string;
        requiredHeaders?: Record<string, string>;
        error?: { message?: string };
      };

      if (!presignRes.ok || !presignJson.uploadUrl || !presignJson.publicUrl) {
        showNotice(presignJson.error?.message ?? "Gagal meminta URL unggah logo.");
        return;
      }

      const putRes = await fetch(presignJson.uploadUrl, {
        method: "PUT",
        headers: presignJson.requiredHeaders ?? { "Content-Type": compressed.contentType },
        body: compressed.blob,
      });

      if (!putRes.ok) {
        showNotice("Gagal mengunggah logo ke R2.");
        return;
      }

      setLogoUrl(presignJson.publicUrl);
      showNotice("Logo WO berhasil diunggah");
    } catch {
      showNotice("Gagal mengompresi file logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSaveBranding(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingBrand(true);
    try {
      if (mode === "local") {
        showNotice("Profil White-Label WO disimpan (mode lokal)");
        return;
      }

      const res = await fetch("/api/reseller/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand_name: brandName,
          wa_number: waNumber,
          logo_url: logoUrl && !logoUrl.startsWith("blob:") ? logoUrl : null,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };

      if (!res.ok) {
        showNotice(json.error?.message ?? "Gagal menyimpan profil WO.");
        return;
      }

      showNotice("Profil White-Label WO berhasil diperbarui");
    } finally {
      setSavingBrand(false);
    }
  }

  async function handlePurchaseQuota(pack: "quota_10" | "quota_25") {
    setBuyingPack(pack);
    try {
      const delta = pack === "quota_25" ? 25 : 10;

      if (mode === "local") {
        const nextBalance = quotaBalance + delta;
        const nextExp = new Date(Date.now() + 365 * 86_400_000).toISOString();
        setQuotaBalance(nextBalance);
        setQuotaExpiresAt(nextExp);
        setLedgers((prev) => [
          {
            id: `led-${Date.now()}`,
            delta,
            balance_after: nextBalance,
            reason: "purchase",
            note: `Simulasi pembelian ${pack === "quota_25" ? "25" : "10"} kuota WO`,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        showNotice(`+${delta} kuota WO ditambahkan (simulasi lokal)`);
        return;
      }

      const res = await fetch("/api/checkout/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_type: pack,
          payment_method: paymentMethod,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        paymentUrl?: string;
        error?: { message?: string };
      };

      if (!res.ok || !json.paymentUrl) {
        showNotice(json.error?.message ?? "Gagal membuat invoice kuota WO.");
        return;
      }

      window.location.href = json.paymentUrl;
    } finally {
      setBuyingPack(null);
    }
  }

  const vaExtra = paymentMethod === "va" ? PRICING.VA_ADMIN_FEE_IDR : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Dashboard
            </Link>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Portal Reseller &amp; Wedding Organizer
              </div>
              <div className="text-[11px] text-slate-500">
                Kelola saldo kuota &amp; identitas White-Label pada footer undangan klien
              </div>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tabular-nums">
            Saldo: {quotaBalance} Kuota
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">
        {notice && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-slate-900 text-white text-xs font-medium"
          >
            {notice}
          </div>
        )}

        {/* Ringkasan Saldo & Top-Up Paket Kuota */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Saldo Kuota White-Label
              </div>
              <div className="text-4xl font-bold tabular-nums">{quotaBalance} Kuota</div>
              <p className="text-xs text-slate-300 pt-1">
                {quotaExpiresAt
                  ? `Berlaku hingga ${formatIndonesianDateLong(quotaExpiresAt.slice(0, 10))}`
                  : "Setiap pengisian paket kuota aktif selama 365 hari."}
              </p>
            </div>
            <div className="text-[11px] text-slate-300 border-t border-slate-800 pt-3 leading-relaxed">
              1 kuota mengaktifkan 1 undangan klien setara fitur penuh <strong>Pro 3D</strong>{" "}
              dengan identitas brand WO Anda di bagian penutup undangan.
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Isi Ulang Paket Kuota WO</h2>
              <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("qris")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${
                    paymentMethod === "qris"
                      ? "font-semibold bg-white text-slate-900 shadow-xs"
                      : "font-medium text-slate-600"
                  }`}
                >
                  QRIS (Rp0 Admin)
                </button>
                {!isManualPaymentMode() && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("va")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${
                      paymentMethod === "va"
                        ? "font-semibold bg-white text-slate-900 shadow-xs"
                        : "font-medium text-slate-600"
                    }`}
                  >
                    Virtual Account (+Rp4.440)
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-900">Paket 10 Kuota Klien</div>
                  <div className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
                    {formatRupiah(prices.WO_QUOTA_10_IDR + vaExtra)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Modal {formatRupiah(Math.round(prices.WO_QUOTA_10_IDR / 10))} / undangan klien
                  </div>
                </div>
                <button
                  type="button"
                  disabled={buyingPack !== null}
                  onClick={() => void handlePurchaseQuota("quota_10")}
                  className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {buyingPack === "quota_10" ? "Memproses..." : "Beli 10 Kuota"}
                </button>
              </div>

              <div className="rounded-xl border-2 border-emerald-700 bg-emerald-50/40 p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900">Paket 25 Kuota Klien</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Hemat 25%
                    </span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
                    {formatRupiah(prices.WO_QUOTA_25_IDR + vaExtra)}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Modal {formatRupiah(Math.round(prices.WO_QUOTA_25_IDR / 25))} / undangan klien
                  </div>
                </div>
                <button
                  type="button"
                  disabled={buyingPack !== null}
                  onClick={() => void handlePurchaseQuota("quota_25")}
                  className="w-full py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-50 cursor-pointer"
                >
                  {buyingPack === "quota_25" ? "Memproses..." : "Beli 25 Kuota"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Pengaturan Identitas White-Label */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Identitas Brand White-Label WO</h2>
            <p className="text-xs text-slate-500">
              Ditampilkan otomatis menggantikan watermark Vowli pada seluruh undangan klien yang
              diaktifkan memakai kuota WO.
            </p>
          </div>

          <form onSubmit={handleSaveBranding} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Brand Wedding Organizer
              </label>
              <input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kontak WhatsApp / Instagram WO
              </label>
              <input
                type="text"
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                placeholder="@aurelia.wedding / 0812..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex min-w-0 max-w-full items-center gap-3">
                {logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt="Logo WO"
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                  />
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingLogo}
                  onChange={(e) => void handleUploadLogo(e.target.files?.[0])}
                  className="w-full min-w-0 max-w-full text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700"
                />
              </div>

              <button
                type="submit"
                disabled={savingBrand}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {savingBrand ? "Menyimpan..." : "Simpan Identitas WO"}
              </button>
            </div>
          </form>
        </section>

        {/* Riwayat Mutasi Kuota (quota_ledgers) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Jejak Audit Saldo Kuota (`quota_ledgers`)</h2>
          {ledgers.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada riwayat pembelian atau pemakaian kuota.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {ledgers.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {item.note || item.reason}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {item.created_at.slice(0, 10)}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div
                      className={`font-bold ${
                        item.delta > 0 ? "text-emerald-700" : "text-slate-800"
                      }`}
                    >
                      {item.delta > 0 ? `+${item.delta}` : item.delta} Kuota
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Sisa: {item.balance_after}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
