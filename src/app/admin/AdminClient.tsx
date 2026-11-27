"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatRupiah } from "@/lib/format";
import {
  PRICE_FIELD_META,
  PRICE_MIN_IDR,
  type PriceTable,
  type PricingSettings,
} from "@/lib/payments/priceTable";

const VOUCHER_ITEM_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: "lite", label: "Paket Lite" },
  { id: "pro", label: "Paket Pro" },
  { id: "renew_1y", label: "Perpanjangan" },
  { id: "quota_10", label: "WO 10 kuota" },
  { id: "quota_25", label: "WO 25 kuota" },
];

function voucherItemLabel(id: string): string {
  return VOUCHER_ITEM_OPTIONS.find((o) => o.id === id)?.label ?? id;
}

/** ISO timestamptz -> YYYY-MM-DD menurut WIB. */
function isoToWibDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 7 * 3_600_000);
  return d.toISOString().slice(0, 10);
}

export interface AdminTransactionItem {
  id: string;
  gateway_ref: string;
  item_type: string;
  payment_method: string;
  gross_amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface AdminWebhookLogItem {
  id: string;
  gateway_provider: string;
  gateway_ref: string | null;
  signature_valid: boolean;
  event_status: string | null;
  outcome: string;
  created_at: string;
}

export interface AdminVoucherItem {
  code: string;
  description: string;
  discount_type: "fixed" | "percent";
  discount_value: number;
  applicable_items: string[];
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  expires_at: string | null;
}

export interface AdminThemeItem {
  id: string;
  name: string;
  min_tier: "lite" | "pro";
  supports_3d: boolean;
  is_active: boolean;
}

export interface AdminResellerItem {
  user_id: string;
  brand_name: string;
  wa_number: string | null;
  quota_balance: number;
  quota_expires_at: string | null;
}

interface AdminClientProps {
  mode: "cloud" | "local";
  stats: {
    totalGmvIdr: number;
    paidTransactionsCount: number;
    activeInvitationsCount: number;
    draftInvitationsCount: number;
    resellersCount: number;
    totalWoQuotaCirculation: number;
  };
  initialTransactions: AdminTransactionItem[];
  initialWebhookLogs: AdminWebhookLogItem[];
  initialVouchers: AdminVoucherItem[];
  initialPricing: PricingSettings;
  initialThemes: AdminThemeItem[];
  initialResellers: AdminResellerItem[];
}

export function AdminClient({
  mode,
  stats,
  initialTransactions,
  initialWebhookLogs,
  initialVouchers,
  initialPricing,
  initialThemes,
  initialResellers,
}: AdminClientProps) {
  const [tab, setTab] = useState<
    "overview" | "tx" | "webhooks" | "pricing" | "vouchers" | "catalog"
  >("overview");
  const [txQuery, setTxQuery] = useState("");
  const [transactions, setTransactions] = useState<AdminTransactionItem[]>(initialTransactions);
  const [confirmingRef, setConfirmingRef] = useState<string | null>(null);
  const [vouchers, setVouchers] = useState<AdminVoucherItem[]>(initialVouchers);
  const [themes, setThemes] = useState<AdminThemeItem[]>(initialThemes);

  const [newCode, setNewCode] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newType, setNewType] = useState<"fixed" | "percent">("fixed");
  const [newVal, setNewVal] = useState(20000);
  const [newMaxUses, setNewMaxUses] = useState<number | "">(500);
  const [newItems, setNewItems] = useState<string[]>(["lite", "pro"]);
  const [newExpiresOn, setNewExpiresOn] = useState("");
  const [voucherBusy, setVoucherBusy] = useState(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const [prices, setPrices] = useState<PriceTable>(initialPricing.prices);
  const [savedPrices, setSavedPrices] = useState<PriceTable>(initialPricing.prices);
  const [featuredCode, setFeaturedCode] = useState<string>(initialPricing.featuredVoucherCode ?? "");
  const [savedFeaturedCode, setSavedFeaturedCode] = useState<string>(
    initialPricing.featuredVoucherCode ?? "",
  );
  const [pricingBusy, setPricingBusy] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const pricingDirty =
    featuredCode !== savedFeaturedCode ||
    PRICE_FIELD_META.some((f) => prices[f.key] !== savedPrices[f.key]);

  const [notice, setNotice] = useState<string | null>(null);

  function showNotice(msg: string) {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 2800);
  }

  const pendingTxCount = transactions.filter((t) => t.status === "pending").length;

  async function handleConfirmPaid(tx: AdminTransactionItem) {
    const typed = window.prompt(
      `Tandai ${tx.gateway_ref} sebagai LUNAS\n\nBuka mutasi rekening/QRIS Anda, lalu ketik NOMINAL yang benar-benar masuk (angka saja, tanpa titik).\nTagihan pesanan ini: ${formatRupiah(tx.gross_amount)}.\n\nUndangan atau kuota pelanggan langsung aktif setelah ini.`,
      "",
    );
    if (typed === null) return;
    const receivedAmount = Number(typed.replace(/[^0-9]/g, ""));
    if (!Number.isInteger(receivedAmount) || receivedAmount <= 0) {
      showNotice("Nominal belum diisi. Pesanan tidak ditandai lunas.");
      return;
    }
    if (receivedAmount !== tx.gross_amount) {
      showNotice(
        `Nominal ${formatRupiah(receivedAmount)} tidak sama dengan tagihan ${formatRupiah(tx.gross_amount)}. Pesanan tidak ditandai lunas.`,
      );
      return;
    }

    if (mode === "local") {
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === tx.id ? { ...t, status: "paid", paid_at: new Date().toISOString() } : t,
        ),
      );
      showNotice(`${tx.gateway_ref} ditandai lunas (mode lokal).`);
      return;
    }

    setConfirmingRef(tx.gateway_ref);
    try {
      const res = await fetch("/api/admin/transactions/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateway_ref: tx.gateway_ref, received_amount: receivedAmount }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) {
        showNotice(json.error?.message ?? "Gagal menandai lunas.");
        return;
      }
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === tx.id ? { ...t, status: "paid", paid_at: new Date().toISOString() } : t,
        ),
      );
      showNotice(`${tx.gateway_ref} lunas. Pesanan pelanggan sudah aktif.`);
    } finally {
      setConfirmingRef(null);
    }
  }

  const filteredTx = useMemo(() => {
    const q = txQuery.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (t) =>
        t.gateway_ref.toLowerCase().includes(q) ||
        t.item_type.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q),
    );
  }, [transactions, txQuery]);

  function resetVoucherForm() {
    setNewCode("");
    setNewDesc("");
    setNewType("fixed");
    setNewVal(20000);
    setNewMaxUses(500);
    setNewItems(["lite", "pro"]);
    setNewExpiresOn("");
    setVoucherError(null);
  }

  function loadVoucherIntoForm(v: AdminVoucherItem) {
    setNewCode(v.code);
    setNewDesc(v.description);
    setNewType(v.discount_type);
    setNewVal(v.discount_value);
    setNewMaxUses(v.max_uses ?? "");
    setNewItems(v.applicable_items);
    setNewExpiresOn(isoToWibDate(v.expires_at));
    setVoucherError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleCreateVoucher(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanCode = newCode.trim().toUpperCase();
    setVoucherError(null);

    if (!/^[A-Z0-9_-]{3,32}$/.test(cleanCode)) {
      setVoucherError("Kode 3–32 karakter, hanya huruf, angka, - atau _.");
      return;
    }
    if (newItems.length === 0) {
      setVoucherError("Pilih minimal satu paket tempat voucher berlaku.");
      return;
    }
    if (newVal <= 0 || (newType === "percent" && newVal > 100)) {
      setVoucherError(
        newType === "percent" ? "Persen diskon harus 1–100." : "Potongan harus lebih dari Rp0.",
      );
      return;
    }

    const existing = vouchers.find((v) => v.code === cleanCode);
    const payload = {
      code: cleanCode,
      description: newDesc.trim(),
      discount_type: newType,
      discount_value: Math.round(newVal),
      applicable_items: newItems,
      max_uses: newMaxUses === "" ? null : Math.max(1, Math.round(newMaxUses)),
      expires_on: newExpiresOn || null,
      is_active: existing ? existing.is_active : true,
    };

    if (mode === "local") {
      setVouchers((prev) => [
        {
          code: cleanCode,
          description: payload.description,
          discount_type: payload.discount_type,
          discount_value: payload.discount_value,
          applicable_items: payload.applicable_items,
          max_uses: payload.max_uses,
          used_count: existing?.used_count ?? 0,
          is_active: payload.is_active,
          expires_at: payload.expires_on ? `${payload.expires_on}T16:59:59.000Z` : null,
        },
        ...prev.filter((v) => v.code !== cleanCode),
      ]);
      resetVoucherForm();
      showNotice(`Voucher ${cleanCode} disimpan (simulasi lokal)`);
      return;
    }

    setVoucherBusy(true);
    try {
      const res = await fetch("/api/admin/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        voucher?: AdminVoucherItem;
        error?: { message?: string };
      };
      if (!res.ok || !json.voucher) {
        setVoucherError(json.error?.message ?? "Gagal menyimpan voucher.");
        return;
      }
      const saved = json.voucher;
      setVouchers((prev) => [saved, ...prev.filter((v) => v.code !== saved.code)]);
      resetVoucherForm();
      showNotice(`Voucher ${cleanCode} disimpan`);
    } finally {
      setVoucherBusy(false);
    }
  }

  async function handleToggleVoucher(code: string, nextActive: boolean) {
    if (mode === "cloud") {
      const res = await fetch("/api/admin/vouchers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, is_active: nextActive }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        showNotice(json.error?.message ?? `Gagal mengubah status ${code}.`);
        return;
      }
    }
    setVouchers((prev) =>
      prev.map((v) => (v.code === code ? { ...v, is_active: nextActive } : v)),
    );
    showNotice(nextActive ? `Voucher ${code} diaktifkan` : `Voucher ${code} dimatikan`);
  }

  async function handleSavePricing(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPricingError(null);

    const bad = PRICE_FIELD_META.find(
      (f) => !Number.isInteger(prices[f.key]) || prices[f.key] < PRICE_MIN_IDR,
    );
    if (bad) {
      setPricingError(`${bad.label}: isi harga minimal ${formatRupiah(PRICE_MIN_IDR)}.`);
      return;
    }

    const payload = { prices, featured_voucher_code: featuredCode || null };

    if (mode === "local") {
      setSavedPrices(prices);
      setSavedFeaturedCode(featuredCode);
      showNotice("Harga disimpan (simulasi lokal)");
      return;
    }

    setPricingBusy(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) {
        setPricingError(json.error?.message ?? "Gagal menyimpan harga.");
        return;
      }
      setSavedPrices(prices);
      setSavedFeaturedCode(featuredCode);
      showNotice("Harga baru tersimpan dan langsung dipakai di halaman utama & checkout");
    } finally {
      setPricingBusy(false);
    }
  }

  async function handleToggleTheme(themeId: string, nextActive: boolean) {
    setThemes((prev) =>
      prev.map((t) => (t.id === themeId ? { ...t, is_active: nextActive } : t)),
    );
    if (mode === "cloud") {
      await fetch("/api/admin/themes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme_id: themeId, is_active: nextActive }),
      });
    }
    showNotice(`Visibilitas tema ${themeId} diperbarui`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Dashboard
            </Link>
            <div>
              <div className="text-sm font-bold text-slate-900">Panel Owner Vowli (`/admin`)</div>
              <div className="text-[11px] text-slate-500">
                Pemantauan GMV, transaksi QRIS/VA, audit keamanan webhook, voucher, &amp; WO
              </div>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold">
            {mode === "local" ? "Pratinjau Admin Lokal" : "Admin Terverifikasi"}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-5">
        {notice && (
          <div
            role="status"
            className="p-3 rounded-xl bg-slate-900 text-white text-xs font-medium"
          >
            {notice}
          </div>
        )}

        <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              { id: "overview", label: "Ringkasan GMV" },
              { id: "tx", label: pendingTxCount > 0 ? `Transaksi (${pendingTxCount} menunggu)` : "Transaksi" },
              { id: "webhooks", label: "Log Webhook & Signature" },
              { id: "pricing", label: "Harga" },
              { id: "vouchers", label: "Kode Promo" },
              { id: "catalog", label: "Tema & Kuota WO" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                tab === item.id
                  ? "font-semibold bg-slate-900 text-white"
                  : "font-medium bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {tab === "overview" && (
          <section className="grid grid-cols-2 lg:grid-cols-3 gap-4 tabular-nums">
            <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-400">Total GMV Terverifikasi</div>
              <div className="text-2xl sm:text-3xl font-bold">
                {formatRupiah(stats.totalGmvIdr)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500">Transaksi Lunas</div>
              <div className="text-2xl font-bold text-emerald-700">
                {stats.paidTransactionsCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500">Undangan Aktif (1 Thn)</div>
              <div className="text-2xl font-bold text-slate-900">
                {stats.activeInvitationsCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500">Undangan Draf</div>
              <div className="text-2xl font-bold text-amber-700">
                {stats.draftInvitationsCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500">Partner Reseller WO</div>
              <div className="text-2xl font-bold text-slate-900">{stats.resellersCount}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500">Saldo Kuota WO Beredar</div>
              <div className="text-2xl font-bold text-emerald-800">
                {stats.totalWoQuotaCirculation}
              </div>
            </div>
          </section>
        )}

        {tab === "tx" && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Daftar Invoice Pembayaran</h2>
                <p className="text-[11px] text-slate-500">
                  {pendingTxCount > 0
                    ? `${pendingTxCount} menunggu konfirmasi. Cocokkan kode pesanan & nominal dengan bukti di WhatsApp, lalu tekan Tandai Lunas.`
                    : "Tidak ada pembayaran yang menunggu konfirmasi."}
                </p>
              </div>
              <input
                type="search"
                value={txQuery}
                onChange={(e) => setTxQuery(e.target.value)}
                placeholder="Cari referensi VWL-... atau status"
                className="w-full sm:w-64 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Gateway Ref</th>
                    <th className="py-2 pr-3">Paket</th>
                    <th className="py-2 pr-3">Metode</th>
                    <th className="py-2 pr-3">Nominal</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Waktu</th>
                    <th className="py-2">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredTx.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 font-mono-tabular font-semibold">
                        {tx.gateway_ref}
                      </td>
                      <td className="py-2.5 pr-3 uppercase">{tx.item_type}</td>
                      <td className="py-2.5 pr-3 uppercase">{tx.payment_method}</td>
                      <td className="py-2.5 pr-3 font-semibold">{formatRupiah(tx.gross_amount)}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            tx.status === "paid"
                              ? "bg-emerald-100 text-emerald-800"
                              : tx.status === "pending"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">{tx.created_at.slice(0, 16)}</td>
                      <td className="py-2.5">
                        {(tx.status === "pending" || tx.status === "expired") && (
                          <button
                            type="button"
                            disabled={confirmingRef === tx.gateway_ref}
                            onClick={() => void handleConfirmPaid(tx)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            {confirmingRef === tx.gateway_ref ? "Memproses..." : "Tandai Lunas"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "webhooks" && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Audit Log Notifikasi Webhook (`payment_webhook_logs`)
            </h2>
            <div className="divide-y divide-slate-100 text-xs">
              {initialWebhookLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="font-mono-tabular font-semibold text-slate-900">
                      {log.gateway_ref || "(tanpa order_id)"} · {log.outcome}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Provider: {log.gateway_provider} · Event: {log.event_status || "-"} ·{" "}
                      {log.created_at.slice(0, 19)}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      log.signature_valid
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {log.signature_valid ? "SIGNATURE VALID" : "SIGNATURE DITOLAK"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "pricing" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={(e) => void handleSavePricing(e)}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
            >
              <div>
                <h2 className="text-sm font-bold text-slate-900">Atur Harga Paket</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Isi dalam Rupiah tanpa titik. Harga baru dipakai di halaman utama, builder,
                  dan checkout paling lambat 1 menit setelah disimpan. Tagihan yang sudah dibuat
                  tetap memakai harga lama.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PRICE_FIELD_META.map((f) => (
                  <label key={f.key} className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-800">{f.label}</span>
                    <div className="flex items-center rounded-xl border border-slate-200 focus-within:border-slate-900 bg-white">
                      <span className="pl-3 text-xs text-slate-500">Rp</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={PRICE_MIN_IDR}
                        step={1000}
                        required
                        value={Number.isFinite(prices[f.key]) ? prices[f.key] : ""}
                        onChange={(e) =>
                          setPrices((prev) => ({ ...prev, [f.key]: Math.round(Number(e.target.value)) }))
                        }
                        className="w-full bg-transparent px-2 py-2 text-sm tabular-nums outline-none"
                      />
                    </div>
                    <span className="block text-[10px] text-slate-500">
                      {f.hint} · tampil {formatRupiah(prices[f.key] || 0)}
                      {prices[f.key] !== savedPrices[f.key] && (
                        <span className="text-amber-700"> · sebelumnya {formatRupiah(savedPrices[f.key])}</span>
                      )}
                    </span>
                  </label>
                ))}
              </div>

              <label className="block space-y-1 pt-3 border-t border-slate-100">
                <span className="text-xs font-semibold text-slate-800">
                  Promo yang ditonjolkan di kartu Pro halaman utama
                </span>
                <select
                  value={featuredCode}
                  onChange={(e) => setFeaturedCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="">Tidak ada (sembunyikan)</option>
                  {vouchers
                    .filter((v) => v.applicable_items.includes("pro"))
                    .map((v) => (
                      <option key={v.code} value={v.code}>
                        {v.code} ·{" "}
                        {v.discount_type === "fixed"
                          ? formatRupiah(v.discount_value)
                          : `${v.discount_value}%`}
                        {v.is_active ? "" : " (nonaktif)"}
                      </option>
                    ))}
                </select>
                <span className="block text-[10px] text-slate-500">
                  Hanya tampil bila voucher masih aktif, belum lewat tanggal, dan berlaku untuk Pro.
                </span>
              </label>

              {pricingError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {pricingError}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={pricingBusy || !pricingDirty}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {pricingBusy ? "Menyimpan…" : pricingDirty ? "Simpan Harga" : "Harga sudah tersimpan"}
                </button>
                {pricingDirty && !pricingBusy && (
                  <button
                    type="button"
                    onClick={() => {
                      setPrices(savedPrices);
                      setFeaturedCode(savedFeaturedCode);
                      setPricingError(null);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Batalkan
                  </button>
                )}
              </div>
            </form>

            <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs text-slate-600">
              <h2 className="text-sm font-bold text-slate-900">Catatan</h2>
              <p>
                Biaya admin Virtual Account ({formatRupiah(4_440)}) mengikuti tarif payment
                gateway dan tidak diatur di sini. Selama mode QRIS manual, pembeli tidak dikenai
                biaya tambahan.
              </p>
              <p>
                Untuk potongan sementara, lebih aman pakai <strong>Kode Promo</strong> daripada
                menurunkan harga, karena promo bisa dimatikan kapan saja.
              </p>
            </aside>
          </section>
        )}

        {tab === "vouchers" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={(e) => void handleCreateVoucher(e)}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3 self-start"
            >
              <h2 className="text-sm font-bold text-slate-900">
                {vouchers.some((v) => v.code === newCode.trim().toUpperCase())
                  ? `Ubah Voucher ${newCode.trim().toUpperCase()}`
                  : "Buat Voucher Baru"}
              </h2>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-800">Kode voucher</span>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase().replace(/\s/g, ""))}
                  placeholder="contoh: HEMAT10"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs uppercase font-mono-tabular"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-800">Keterangan (opsional)</span>
                <input
                  type="text"
                  maxLength={180}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="contoh: Promo pameran pernikahan Desember"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-800">Jenis potongan</span>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as "fixed" | "percent")}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <option value="fixed">Rupiah (Rp)</option>
                    <option value="percent">Persen (%)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-800">
                    {newType === "fixed" ? "Besar potongan (Rp)" : "Besar potongan (%)"}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={newType === "percent" ? 100 : undefined}
                    value={newVal}
                    onChange={(e) => setNewVal(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
                  />
                </label>
              </div>

              <fieldset className="space-y-1">
                <legend className="text-xs font-semibold text-slate-800">Berlaku untuk</legend>
                <div className="flex flex-wrap gap-1.5">
                  {VOUCHER_ITEM_OPTIONS.map((opt) => {
                    const on = newItems.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          on
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={on}
                          onChange={(e) =>
                            setNewItems((prev) =>
                              e.target.checked
                                ? [...prev, opt.id]
                                : prev.filter((id) => id !== opt.id),
                            )
                          }
                        />
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-800">Batas pemakaian</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={newMaxUses}
                    onChange={(e) =>
                      setNewMaxUses(e.target.value === "" ? "" : Number(e.target.value) || 1)
                    }
                    placeholder="Kosong = tanpa batas"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-800">Berlaku sampai</span>
                  <input
                    type="date"
                    value={newExpiresOn}
                    onChange={(e) => setNewExpiresOn(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </label>
              </div>
              <p className="text-[10px] text-slate-500">
                Kosongkan batas pemakaian atau tanggal bila tidak ingin dibatasi.
              </p>

              {voucherError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {voucherError}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={voucherBusy}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {voucherBusy ? "Menyimpan…" : "Simpan Voucher"}
                </button>
                {(newCode || newDesc) && !voucherBusy && (
                  <button
                    type="button"
                    onClick={resetVoucherForm}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Kosongkan
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Daftar Voucher</h2>
              {vouchers.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Belum ada voucher. Buat yang pertama di formulir sebelah.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {vouchers.map((v) => {
                    const expired =
                      v.expires_at !== null && new Date(v.expires_at).getTime() <= Date.now();
                    const exhausted = v.max_uses !== null && v.used_count >= v.max_uses;
                    return (
                      <div key={v.code} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-mono-tabular font-bold text-slate-900">
                            {v.code}{" "}
                            <span className="font-sans font-normal text-slate-500">
                              ·{" "}
                              {v.discount_type === "fixed"
                                ? formatRupiah(v.discount_value)
                                : `${v.discount_value}%`}
                            </span>{" "}
                            <span
                              className={`ml-1 px-1.5 py-0.5 rounded-md font-sans text-[10px] font-semibold ${
                                v.is_active
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {v.is_active ? "Aktif" : "Mati"}
                            </span>
                          </div>
                          {v.description && (
                            <div className="text-[11px] text-slate-600 truncate">{v.description}</div>
                          )}
                          <div className="text-[11px] text-slate-500">
                            {v.applicable_items.map(voucherItemLabel).join(", ")} · terpakai{" "}
                            {v.used_count} / {v.max_uses ?? "tanpa batas"}
                            {v.expires_at ? ` · s/d ${isoToWibDate(v.expires_at)}` : ""}
                          </div>
                          {(expired || exhausted) && (
                            <div className="text-[11px] font-semibold text-amber-700">
                              {expired ? "Sudah lewat tanggal berlaku" : "Kuota pemakaian habis"}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => loadVoucherIntoForm(v)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleVoucher(v.code, !v.is_active)}
                            className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              v.is_active
                                ? "bg-white text-red-700 border border-red-200 hover:bg-red-50"
                                : "bg-emerald-600 text-white border border-emerald-600 hover:bg-emerald-700"
                            }`}
                          >
                            {v.is_active ? "Matikan" : "Aktifkan"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {tab === "catalog" && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Katalog Tema Terdaftar</h2>
              <div className="divide-y divide-slate-100 text-xs">
                {themes.map((th) => (
                  <div
                    key={th.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{th.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {th.id} · {th.min_tier.toUpperCase()}
                        {th.supports_3d ? " · 3D" : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleTheme(th.id, !th.is_active)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        th.is_active
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-slate-100 text-slate-600 border border-slate-200"
                      }`}
                    >
                      {th.is_active ? "Ditampilkan" : "Disembunyikan"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Saldo Kuota Partner WO</h2>
              {initialResellers.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada partner WO terdaftar.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {initialResellers.map((wo) => (
                    <div
                      key={wo.user_id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{wo.brand_name}</div>
                        <div className="text-[11px] text-slate-500">{wo.wa_number || "-"}</div>
                      </div>
                      <div className="font-bold tabular-nums text-emerald-800">
                        {wo.quota_balance} Kuota
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
