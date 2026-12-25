"use client";

import { isManualPaymentMode } from "@/lib/payments/mode";
import Link from "next/link";
import { useState, useEffect } from "react";
import type { FeaturedVoucher } from "@/lib/promo/autoVoucher";
import {
  STUDIO_BTN_GOLD,
  STUDIO_BTN_PRIMARY,
  STUDIO_INPUT,
  StudioTopBar,
} from "@/components/studio/StudioTopBar";
import { PRICING } from "@/lib/constants";
import { DEFAULT_PRICE_TABLE, type PriceTable } from "@/lib/payments/priceTable";
import { formatIndonesianDateLong, formatRupiah } from "@/lib/format";
import { compressImageToWebP } from "@/lib/media/compress";
import type { PaymentMethodCode } from "@/types/invitation";
import { WoLandingSettings, type WoLandingInitial, type WoThemeOption } from "@/app/reseller/WoLandingSettings";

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
  featuredVoucher?: FeaturedVoucher | null;
  initialLanding?: WoLandingInitial;
  themeOptions?: ReadonlyArray<WoThemeOption>;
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
  featuredVoucher = null,
  initialLanding = { enabled: false, slug: "", tagline: "", themes: [] },
  themeOptions = [],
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
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherCheck, setVoucherCheck] = useState<{
    code: string;
    discounts: Partial<Record<"quota_10" | "quota_25", number>>;
  } | null>(null);
  const [voucherChecking, setVoucherChecking] = useState(false);

  // Hanya promo pilihan owner yang berlaku untuk paket kuota WO yang diisikan otomatis.
  useEffect(() => {
    if (featuredVoucher?.items.some((item) => item === "quota_10" || item === "quota_25")) {
      setVoucherInput((prev) => prev || featuredVoucher.code);
    }
  }, [featuredVoucher]);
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

  async function handleApplyVoucher() {
    const code = voucherInput.trim().toUpperCase();
    setVoucherCheck(null);
    if (!code) {
      showNotice("Ketik kode voucher dulu.");
      return;
    }
    if (mode === "local") {
      showNotice("Voucher hanya bisa dicek pada mode cloud.");
      return;
    }
    setVoucherChecking(true);
    try {
      const discounts: Partial<Record<"quota_10" | "quota_25", number>> = {};
      let lastReason = "Kode voucher belum bisa dipakai.";
      for (const pack of ["quota_10", "quota_25"] as const) {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ item_type: pack, payment_method: paymentMethod, voucher_code: code }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          quote?: { discountAmount: number; appliedVoucherCode: string | null; voucherRejectionReason: string | null };
          error?: { message?: string };
        };
        if (!res.ok || !json.quote) {
          lastReason = json.error?.message ?? lastReason;
          continue;
        }
        if (json.quote.appliedVoucherCode && json.quote.discountAmount > 0) {
          discounts[pack] = json.quote.discountAmount;
        } else if (json.quote.voucherRejectionReason) {
          lastReason = json.quote.voucherRejectionReason;
        }
      }
      if (Object.keys(discounts).length === 0) {
        showNotice(lastReason);
        return;
      }
      setVoucherCheck({ code, discounts });
      showNotice(`Voucher ${code} diterapkan.`);
    } finally {
      setVoucherChecking(false);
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
          voucher_code: voucherCheck && voucherCheck.discounts[pack] ? voucherCheck.code : undefined,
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
  const perUnit10 = prices.WO_QUOTA_10_IDR / 10;
  const perUnit25 = prices.WO_QUOTA_25_IDR / 25;
  const savePct = perUnit10 > 0 ? Math.round((1 - perUnit25 / perUnit10) * 100) : 0;

  return (
    <div className="vowli-ui min-h-screen flex flex-col bg-vowli-canvas text-vowli-ink">
      <StudioTopBar
        maxWidth="max-w-5xl"
        back={{ href: "/dashboard", label: "← Dashboard" }}
        title="Portal Wedding Organizer"
        subtitle="Kuota klien dan identitas white-label"
        actions={
          <span className="vowli-num h-8 px-3 inline-flex items-center rounded-pill bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
            Saldo {quotaBalance} kuota
          </span>
        }
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 sm:py-10 space-y-10">
        {notice && (
          <div role="status" className="rounded-control bg-vowli-ink text-white text-sm px-4 py-3">
            {notice}
          </div>
        )}

        {/* Blok A: saldo kuota + isi ulang */}
        <section aria-labelledby="blok-kuota" className="space-y-4">
          <h2 id="blok-kuota" className="text-xl font-bold tracking-tight">Kuota klien</h2>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 rounded-card bg-vowli-ink text-white p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="text-sm text-white/70">Saldo saat ini</div>
                <div className="vowli-num text-5xl font-bold mt-1">{quotaBalance}</div>
                <p className="text-sm text-white/70 mt-1">
                  {quotaExpiresAt
                    ? `Berlaku sampai ${formatIndonesianDateLong(quotaExpiresAt.slice(0, 10))}`
                    : "Tiap pengisian kuota aktif selama 365 hari."}
                </p>
              </div>
              <p className="text-sm text-white/80 leading-relaxed border-t border-white/15 pt-4">
                1 kuota mengaktifkan 1 undangan klien dengan fitur Pro dan nama brand Anda di bagian penutup.
              </p>
            </div>

            <div className="lg:col-span-8 rounded-card bg-white border border-vowli-line shadow-sm p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-semibold">Isi ulang kuota</h3>
                <div role="group" aria-label="Metode bayar" className="inline-flex p-1 rounded-pill bg-vowli-canvas gap-1">
                  <button
                    type="button"
                    aria-pressed={paymentMethod === "qris"}
                    onClick={() => { setPaymentMethod("qris"); setVoucherCheck(null); }}
                    className={`h-8 px-3 rounded-pill text-sm cursor-pointer ${paymentMethod === "qris" ? "bg-white font-semibold shadow-sm" : "text-vowli-muted font-medium"}`}
                  >
                    QRIS
                  </button>
                  {!isManualPaymentMode() && (
                    <button
                      type="button"
                      aria-pressed={paymentMethod === "va"}
                      onClick={() => { setPaymentMethod("va"); setVoucherCheck(null); }}
                      className={`h-8 px-3 rounded-pill text-sm cursor-pointer ${paymentMethod === "va" ? "bg-white font-semibold shadow-sm" : "text-vowli-muted font-medium"}`}
                    >
                      Virtual Account (+{formatRupiah(PRICING.VA_ADMIN_FEE_IDR)})
                    </button>
                  )}
                </div>
              </div>

              <div id="kode-voucher" className="rounded-control bg-vowli-canvas border border-vowli-line p-3.5 space-y-2">
                <label htmlFor="wo-voucher" className="block text-xs font-bold">Kode Voucher / Promo</label>
                <div className="flex gap-2">
                  <input
                    id="wo-voucher"
                    type="text"
                    value={voucherInput}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => {
                      setVoucherInput(e.target.value.toUpperCase());
                      setVoucherCheck(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleApplyVoucher();
                      }
                    }}
                    placeholder="Masukkan kode voucher"
                    className={`${STUDIO_INPUT} flex-1 min-w-0 uppercase placeholder:normal-case`}
                  />
                  <button
                    type="button"
                    disabled={voucherChecking}
                    onClick={() => void handleApplyVoucher()}
                    className="px-4 min-h-11 rounded-control bg-vowli-ink text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {voucherChecking ? "Mengecek…" : voucherCheck ? "Terpakai ✓" : "Pakai"}
                  </button>
                </div>
                {voucherCheck && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Voucher {voucherCheck.code} diterapkan. Harga di bawah sudah dipotong.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-control border border-vowli-line p-4 flex flex-col gap-4">
                  <div>
                    <div className="text-sm font-semibold">10 kuota</div>
                    <div className="vowli-num text-2xl font-bold mt-1">{formatRupiah(prices.WO_QUOTA_10_IDR + vaExtra - (voucherCheck?.discounts.quota_10 ?? 0))}</div>
                    <div className="vowli-num text-sm text-vowli-muted mt-0.5">{formatRupiah(Math.round(perUnit10))} per klien</div>
                  </div>
                  <button
                    type="button"
                    disabled={buyingPack !== null}
                    onClick={() => void handlePurchaseQuota("quota_10")}
                    className={`${STUDIO_BTN_PRIMARY} w-full mt-auto`}
                  >
                    {buyingPack === "quota_10" ? "Memproses..." : "Beli 10 kuota"}
                  </button>
                </div>

                <div className="relative rounded-control border-2 border-vowli-gold p-4 flex flex-col gap-4">
                  {savePct > 0 && (
                    <span className="absolute -top-3 right-4 h-6 px-3 inline-flex items-center rounded-pill bg-vowli-gold text-white text-xs font-bold vowli-num">
                      Hemat {savePct}%
                    </span>
                  )}
                  <div>
                    <div className="text-sm font-semibold">25 kuota</div>
                    <div className="vowli-num text-2xl font-bold mt-1">{formatRupiah(prices.WO_QUOTA_25_IDR + vaExtra - (voucherCheck?.discounts.quota_25 ?? 0))}</div>
                    <div className="vowli-num text-sm text-vowli-muted mt-0.5">{formatRupiah(Math.round(perUnit25))} per klien</div>
                  </div>
                  <button
                    type="button"
                    disabled={buyingPack !== null}
                    onClick={() => void handlePurchaseQuota("quota_25")}
                    className={`${STUDIO_BTN_GOLD} w-full mt-auto`}
                  >
                    {buyingPack === "quota_25" ? "Memproses..." : "Beli 25 kuota"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Blok B: profil white-label + pratinjau footer */}
        <section aria-labelledby="blok-brand" className="space-y-4">
          <div>
            <h2 id="blok-brand" className="text-xl font-bold tracking-tight">Identitas brand</h2>
            <p className="text-sm text-vowli-muted mt-1">
              Tampil di penutup undangan klien yang diaktifkan dengan kuota, menggantikan penanda Vowli.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form onSubmit={handleSaveBranding} className="lg:col-span-7 rounded-card bg-white border border-vowli-line shadow-sm p-6 space-y-5">
              <div>
                <label htmlFor="wo-brand" className="block text-xs font-semibold text-vowli-muted mb-1.5">Nama brand</label>
                <input id="wo-brand" type="text" required value={brandName} onChange={(e) => setBrandName(e.target.value)} className={STUDIO_INPUT} />
              </div>
              <div>
                <label htmlFor="wo-kontak" className="block text-xs font-semibold text-vowli-muted mb-1.5">WhatsApp atau Instagram</label>
                <input
                  id="wo-kontak"
                  type="text"
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  placeholder="@aurelia.wedding atau 0812..."
                  className={STUDIO_INPUT}
                />
              </div>
              <div>
                <span className="block text-xs font-semibold text-vowli-muted mb-1.5">Logo</span>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-control border border-dashed border-vowli-border bg-vowli-canvas flex items-center justify-center overflow-hidden shrink-0">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt="Logo WO" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-vowli-muted">Logo</span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingLogo}
                    onChange={(e) => void handleUploadLogo(e.target.files?.[0])}
                    aria-label="Unggah logo WO"
                    className="min-w-0 max-w-full text-sm text-vowli-muted file:mr-3 file:h-9 file:px-4 file:rounded-control file:border-0 file:text-sm file:font-semibold file:bg-vowli-canvas file:text-vowli-ink file:cursor-pointer"
                  />
                </div>
                {uploadingLogo && <p className="text-sm text-vowli-muted mt-2">Mengunggah logo...</p>}
              </div>
              <button type="submit" disabled={savingBrand} className={STUDIO_BTN_PRIMARY}>
                {savingBrand ? "Menyimpan..." : "Simpan identitas"}
              </button>
            </form>

            <div className="lg:col-span-5">
              <div className="text-xs font-semibold text-vowli-muted mb-2">Pratinjau footer undangan</div>
              <div className="rounded-card border border-vowli-border bg-vowli-ivory p-6 text-center">
                <div className="mx-auto w-12 h-12 rounded-full border border-vowli-border bg-white overflow-hidden flex items-center justify-center">
                  {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoUrl} alt="" aria-hidden="true" className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-editorial text-xl font-semibold text-vowli-gold-deep">{(brandName.trim()[0] || "W").toUpperCase()}</span>
                  )}
                </div>
                <div className="font-editorial text-xl font-semibold mt-3">{brandName.trim() || "Nama brand Anda"}</div>
                <div className="text-sm text-vowli-muted mt-0.5">{waNumber.trim() || "Kontak WO"}</div>
                <div className="text-xs text-vowli-muted mt-4 pt-3 border-t border-vowli-border">Undangan ini disiapkan oleh {brandName.trim() || "brand Anda"}</div>
              </div>
            </div>
          </div>
        </section>

        <WoLandingSettings
          mode={mode}
          brandName={brandName}
          initial={initialLanding}
          themeOptions={themeOptions}
          onNotice={showNotice}
        />

        {/* Riwayat kuota */}
        <section aria-labelledby="blok-riwayat" className="space-y-4">
          <h2 id="blok-riwayat" className="text-xl font-bold tracking-tight">Riwayat kuota</h2>
          <div className="rounded-card bg-white border border-vowli-line shadow-sm">
            {ledgers.length === 0 ? (
              <p className="text-sm text-vowli-muted p-6">Belum ada pembelian atau pemakaian kuota. Isi ulang kuota di atas untuk mulai mengaktifkan undangan klien.</p>
            ) : (
              <ul className="divide-y divide-vowli-line">
                {ledgers.map((item) => (
                  <li key={item.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{item.note || item.reason}</div>
                      <div className="vowli-num text-sm text-vowli-muted">{item.created_at.slice(0, 10)}</div>
                    </div>
                    <div className="text-right vowli-num shrink-0">
                      <div className={`text-sm font-bold ${item.delta > 0 ? "text-vowli-ok" : "text-vowli-ink"}`}>
                        {item.delta > 0 ? `+${item.delta}` : item.delta} kuota
                      </div>
                      <div className="text-sm text-vowli-muted">Sisa {item.balance_after}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
