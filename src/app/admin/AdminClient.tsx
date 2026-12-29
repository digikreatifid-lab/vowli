"use client";

import {
  FileText,
  Gauge,
  Magnet,
  Palette,
  Rocket,
  Users,
  ReceiptText,
  ShieldCheck,
  Tag,
  Ticket,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PesananCepatPanel } from "@/app/admin/PesananCepatPanel";
import { PelangganPanel } from "@/app/admin/PelangganPanel";
import { LeadsPanel } from "@/app/admin/LeadsPanel";
import { ArtikelPanel } from "@/app/admin/ArtikelPanel";
import {
  STUDIO_BTN_GOLD,
  STUDIO_BTN_PRIMARY,
  STUDIO_BTN_SECONDARY,
  StudioTopBar,
} from "@/components/studio/StudioTopBar";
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
  { id: "gold", label: "Paket Gold" },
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
  /** Terisi untuk pembayaran luar negeri (Stripe), mis. "$29"; kosong = rupiah. */
  amount_label?: string;
  /** Metode bayar sebenarnya (Stripe tampil "Kartu · Stripe (MYR)"). */
  method_label?: string;
  origin?: "stripe" | "local";
  country?: string;
  customer_email?: string | null;
  customer_name?: string | null;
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
  min_tier: "lite" | "pro" | "gold";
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
    revenueByCurrency?: Array<{ currency: string; total: number; count: number }>;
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
    "overview" | "tx" | "webhooks" | "pricing" | "vouchers" | "catalog" | "quick" | "customers" | "leads" | "artikel"
  >("overview");
  const [txQuery, setTxQuery] = useState("");
  const [txStatus, setTxStatus] = useState<"all" | "pending" | "paid" | "expired">("all");
  const [txOrigin, setTxOrigin] = useState<"all" | "local" | "stripe">("all");
  const [inspectLog, setInspectLog] = useState<AdminWebhookLogItem | null>(null);
  const [voucherDrawerOpen, setVoucherDrawerOpen] = useState(false);
  const submitAttempt = useRef(false);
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
    return transactions.filter(
      (t) =>
        (txStatus === "all" || t.status === txStatus) &&
        (txOrigin === "all" || (t.origin ?? "local") === txOrigin) &&
        (!q ||
          (t.customer_email ?? "").toLowerCase().includes(q) ||
          (t.customer_name ?? "").toLowerCase().includes(q) ||
          t.gateway_ref.toLowerCase().includes(q) ||
          t.item_type.toLowerCase().includes(q) ||
          t.status.toLowerCase().includes(q)),
    );
  }, [transactions, txQuery, txStatus, txOrigin]);

  // Tutup laci voucher setelah simpan berhasil (tanpa galat dan tidak sedang memproses).
  useEffect(() => {
    if (submitAttempt.current && !voucherBusy) {
      submitAttempt.current = false;
      if (!voucherError) setVoucherDrawerOpen(false);
    }
  }, [voucherBusy, voucherError, vouchers]);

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
    setVoucherDrawerOpen(true);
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

  const navItems = [
    { id: "overview", label: "Ringkasan", icon: Gauge, badge: 0 },
    { id: "quick", label: "Pesanan Cepat", icon: Rocket, badge: 0 },
    { id: "leads", label: "Leads", icon: Magnet, badge: 0 },
    { id: "artikel", label: "Artikel", icon: FileText, badge: 0 },
    { id: "customers", label: "Pelanggan", icon: Users, badge: 0 },
    { id: "tx", label: "Transaksi", icon: ReceiptText, badge: pendingTxCount },
    { id: "webhooks", label: "Log Webhook", icon: ShieldCheck, badge: 0 },
    { id: "pricing", label: "Harga", icon: Tag, badge: 0 },
    { id: "vouchers", label: "Kode Promo", icon: Ticket, badge: 0 },
    { id: "catalog", label: "Tema & Kuota WO", icon: Palette, badge: 0 },
  ] as const;

  const txCount = (st: "pending" | "paid" | "expired") =>
    transactions.filter((t) => t.status === st).length;

  return (
    <div className="min-h-screen flex flex-col bg-vowli-canvas text-vowli-ink">
      <StudioTopBar
        title="Panel Owner"
        subtitle="GMV, transaksi, webhook, harga, promo, dan WO"
        back={{ href: "/dashboard", label: "← Dashboard" }}
        actions={
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-vowli-ink text-white text-xs font-semibold">
            <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-vowli-ok" />
            {mode === "local" ? "Pratinjau Admin Lokal" : "Admin Terverifikasi"}
          </span>
        }
      />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-8 lg:items-start">
        <aside className="mb-5 lg:mb-0 lg:sticky lg:top-20">
          <nav
            aria-label="Menu admin"
            className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible no-scrollbar pb-1 lg:pb-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setTab(item.id)}
                  className={`vowli-ui shrink-0 h-11 px-3.5 rounded-control inline-flex items-center gap-2.5 text-sm transition-colors duration-150 cursor-pointer ${
                    active
                      ? "font-semibold bg-vowli-ink text-white"
                      : "font-medium text-vowli-muted hover:bg-white hover:text-vowli-ink"
                  }`}
                >
                  <Icon size={16} aria-hidden />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`ml-auto vowli-num min-w-5 h-5 px-1.5 rounded-full grid place-items-center text-xs font-bold ${
                        active ? "bg-white text-vowli-ink" : "bg-vowli-warn text-white"
                      }`}
                      aria-label={`${item.badge} menunggu`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

      <main className="min-w-0 space-y-5">
        {notice && (
          <div
            role="status"
            className="p-3 rounded-control bg-vowli-ink text-white text-sm font-medium"
          >
            {notice}
          </div>
        )}

        {tab === "quick" && <PesananCepatPanel />}
        {tab === "customers" && <PelangganPanel />}
        {tab === "leads" && <LeadsPanel />}
        {tab === "artikel" && <ArtikelPanel />}

        {tab === "overview" && (
          <section className="space-y-4">
            {pendingTxCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-card bg-vowli-gate border border-vowli-gate-line">
                <div className="text-sm text-amber-950">
                  <strong className="vowli-num">{pendingTxCount}</strong> pembayaran menunggu
                  konfirmasi Anda.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTxStatus("pending");
                    setTab("tx");
                  }}
                  className={STUDIO_BTN_GOLD}
                >
                  Tinjau pembayaran
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="col-span-2 lg:col-span-1 bg-vowli-ink text-white rounded-card p-5 space-y-1">
                <div className="text-xs text-white/70">Total GMV terverifikasi</div>
                <div className="vowli-num text-2xl sm:text-[28px] font-bold leading-tight">
                  {formatRupiah(stats.totalGmvIdr)}
                </div>
              </div>
              {(stats.revenueByCurrency ?? []).filter((r) => r.currency !== "IDR").map((r) => {
                const sym: Record<string, string> = { MYR: "RM", SGD: "S$", GBP: "£", USD: "$", AED: "AED " };
                return (
                  <div key={r.currency} className="bg-white border border-vowli-line rounded-card p-5 space-y-1">
                    <div className="text-xs text-vowli-muted">Pendapatan {r.currency} (kartu)</div>
                    <div className="vowli-num text-xl font-bold text-vowli-ink">
                      {(sym[r.currency] ?? r.currency + " ") + (r.total / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] text-vowli-muted">{r.count} transaksi lunas</div>
                  </div>
                );
              })}
              {[
                { label: "Transaksi lunas", v: stats.paidTransactionsCount, tone: "text-vowli-ok" },
                { label: "Undangan aktif (1 tahun)", v: stats.activeInvitationsCount, tone: "text-vowli-ink" },
                { label: "Undangan draf", v: stats.draftInvitationsCount, tone: "text-vowli-warn" },
              ].map((k) => (
                <div key={k.label} className="bg-white border border-vowli-line rounded-card p-5 space-y-1">
                  <div className="text-xs text-vowli-muted">{k.label}</div>
                  <div className={`vowli-num text-2xl sm:text-[28px] font-bold leading-tight ${k.tone}`}>
                    {k.v}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-white border border-vowli-line rounded-card p-4 flex items-center justify-between gap-3">
                <span className="text-sm text-vowli-muted">Partner reseller WO</span>
                <span className="vowli-num text-lg font-bold">{stats.resellersCount}</span>
              </div>
              <div className="bg-white border border-vowli-line rounded-card p-4 flex items-center justify-between gap-3">
                <span className="text-sm text-vowli-muted">Saldo kuota WO beredar</span>
                <span className="vowli-num text-lg font-bold">{stats.totalWoQuotaCirculation}</span>
              </div>
            </div>
          </section>
        )}

        {tab === "tx" && (
          <section className="bg-white border border-vowli-line rounded-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold">Daftar invoice pembayaran</h2>
                <p className="text-sm text-vowli-muted mt-0.5">
                  {pendingTxCount > 0
                    ? `${pendingTxCount} menunggu konfirmasi. Cocokkan kode pesanan dan nominal dengan bukti di WhatsApp, lalu tekan Tandai Lunas.`
                    : "Tidak ada pembayaran yang menunggu konfirmasi."}
                </p>
              </div>
              <input
                type="search"
                value={txQuery}
                onChange={(e) => setTxQuery(e.target.value)}
                placeholder="Cari referensi, email, atau status"
                aria-label="Cari transaksi"
                className="w-full sm:w-64 min-h-11 rounded-field border border-vowli-line bg-white px-3 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
              />
            </div>

            <div role="group" aria-label="Filter status" className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Semua", n: transactions.length },
                  { id: "pending", label: "Menunggu", n: txCount("pending") },
                  { id: "paid", label: "Lunas", n: txCount("paid") },
                  { id: "expired", label: "Kedaluwarsa", n: txCount("expired") },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={txStatus === f.id}
                  onClick={() => setTxStatus(f.id)}
                  className={`vowli-ui h-9 px-3.5 rounded-full text-xs font-semibold border transition-colors duration-150 cursor-pointer ${
                    txStatus === f.id
                      ? "bg-vowli-ink text-white border-vowli-ink"
                      : "bg-white text-vowli-muted border-vowli-line hover:text-vowli-ink"
                  }`}
                >
                  {f.label} <span className="vowli-num opacity-70">{f.n}</span>
                </button>
              ))}
            </div>

            <div role="group" aria-label="Filter asal pembayaran" className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Semua negara" },
                  { id: "local", label: "Indonesia (QRIS)" },
                  { id: "stripe", label: "Luar negeri (kartu)" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={txOrigin === f.id}
                  onClick={() => setTxOrigin(f.id)}
                  className={`vowli-ui h-9 px-3.5 rounded-full text-xs font-semibold border transition-colors duration-150 cursor-pointer ${
                    txOrigin === f.id
                      ? "bg-vowli-ink text-white border-vowli-ink"
                      : "bg-white text-vowli-muted border-vowli-line hover:text-vowli-ink"
                  }`}
                >
                  {f.label} <span className="vowli-num opacity-70">{transactions.filter((t) => f.id === "all" || (t.origin ?? "local") === f.id).length}</span>
                </button>
              ))}
            </div>

            {filteredTx.length === 0 ? (
              <p className="py-8 text-center text-sm text-vowli-muted">
                Tidak ada transaksi yang cocok dengan filter ini.
              </p>
            ) : (
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-left text-sm min-w-[860px]">
                  <thead className="border-b border-vowli-line text-vowli-muted text-xs">
                    <tr>
                      <th className="py-2 px-1 pr-3 font-semibold">Referensi</th>
                      <th className="py-2 pr-3 font-semibold">Pembeli</th>
                      <th className="py-2 pr-3 font-semibold">Paket</th>
                      <th className="py-2 pr-3 font-semibold">Metode</th>
                      <th className="py-2 pr-3 font-semibold text-right">Nominal</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                      <th className="py-2 pr-3 font-semibold">Waktu</th>
                      <th className="py-2 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-vowli-line vowli-num">
                    {filteredTx.map((tx) => (
                      <tr key={tx.id} className="hover:bg-vowli-canvas/60">
                        <td className="py-3 px-1 pr-3 font-mono-tabular font-semibold">
                          {tx.gateway_ref}
                        </td>
                        <td className="py-3 pr-3 text-xs normal-case">
                          <div className="font-semibold truncate max-w-[11rem]">{tx.customer_email ?? "-"}</div>
                          {tx.country ? <div className="text-vowli-muted">{tx.country}</div> : null}
                        </td>
                        <td className="py-3 pr-3 uppercase">{tx.item_type}</td>
                        <td className="py-3 pr-3 uppercase">{tx.method_label ?? tx.payment_method}</td>
                        <td className="py-3 pr-3 font-semibold text-right">
                          {tx.amount_label ?? formatRupiah(tx.gross_amount)}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              tx.status === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : tx.status === "pending"
                                  ? "bg-vowli-gate text-amber-900"
                                  : "bg-vowli-line/70 text-vowli-muted"
                            }`}
                          >
                            {tx.status === "paid"
                              ? "Lunas"
                              : tx.status === "pending"
                                ? "Menunggu"
                                : tx.status === "expired"
                                  ? "Kedaluwarsa"
                                  : tx.status}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-vowli-muted">{tx.created_at.slice(0, 16)}</td>
                        <td className="py-3 text-right">
                          {(tx.status === "pending" || tx.status === "expired") && !tx.amount_label && (
                            <button
                              type="button"
                              disabled={confirmingRef === tx.gateway_ref}
                              onClick={() => void handleConfirmPaid(tx)}
                              className="h-9 px-3 rounded-field bg-vowli-ok text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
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
            )}
          </section>
        )}

        {tab === "webhooks" && (
          <section className="bg-white border border-vowli-line rounded-card p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold">Audit log notifikasi webhook</h2>
              <p className="text-sm text-vowli-muted mt-0.5">
                Setiap notifikasi dari penyedia pembayaran beserta hasil verifikasi tanda tangannya.
              </p>
            </div>
            {initialWebhookLogs.length === 0 ? (
              <p className="py-8 text-center text-sm text-vowli-muted">
                Belum ada notifikasi webhook yang masuk.
              </p>
            ) : (
              <div className="divide-y divide-vowli-line">
                {initialWebhookLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-mono-tabular text-sm font-semibold truncate">
                        {log.gateway_ref || "(tanpa order_id)"} · {log.outcome}
                      </div>
                      <div className="text-xs text-vowli-muted">
                        {log.gateway_provider} · event {log.event_status || "-"} ·{" "}
                        {log.created_at.slice(0, 19)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          log.signature_valid
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {log.signature_valid ? "Tanda tangan valid" : "Tanda tangan ditolak"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspectLog(log)}
                        className="h-9 px-3 rounded-field border border-vowli-line text-xs font-semibold hover:border-vowli-ink cursor-pointer"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "pricing" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={(e) => void handleSavePricing(e)}
              className="lg:col-span-7 bg-white border border-vowli-line rounded-card p-5 space-y-4"
            >
              <div>
                <h2 className="text-sm font-bold text-vowli-ink">Atur Harga Paket</h2>
                <p className="text-xs text-vowli-muted mt-0.5">
                  Isi dalam Rupiah tanpa titik. Harga baru dipakai di halaman utama, builder,
                  dan checkout paling lambat 1 menit setelah disimpan. Tagihan yang sudah dibuat
                  tetap memakai harga lama.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PRICE_FIELD_META.map((f) => (
                  <label key={f.key} className="block space-y-1">
                    <span className="text-xs font-semibold text-vowli-ink">{f.label}</span>
                    <div className="flex items-center rounded-control border border-vowli-line focus-within:border-vowli-ink bg-white">
                      <span className="pl-3 text-xs text-vowli-muted">Rp</span>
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
                    <span className="block text-xs text-vowli-muted">
                      {f.hint} · tampil {formatRupiah(prices[f.key] || 0)}
                      {prices[f.key] !== savedPrices[f.key] && (
                        <span className="text-amber-900"> · sebelumnya {formatRupiah(savedPrices[f.key])}</span>
                      )}
                    </span>
                  </label>
                ))}
              </div>

              <label className="block space-y-1 pt-3 border-t border-vowli-line">
                <span className="text-xs font-semibold text-vowli-ink">
                  Promo utama: kartu Pro halaman depan dan kolom voucher otomatis
                </span>
                <select
                  value={featuredCode}
                  onChange={(e) => setFeaturedCode(e.target.value)}
                  className="w-full rounded-control border border-vowli-line bg-white px-3 py-2 text-xs"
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
                <span className="block text-xs text-vowli-muted">
                  Dipakai bila voucher masih aktif, belum lewat tanggal, dan kuotanya ada. Di kolom voucher
                  pelanggan, kode terisi hanya untuk paket yang dicentang pada voucher (termasuk Perpanjangan).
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
                  className="flex-1 py-2.5 rounded-control bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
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
                    className="px-4 py-2.5 rounded-control border border-vowli-line text-xs font-semibold text-vowli-ink hover:bg-vowli-canvas cursor-pointer"
                  >
                    Batalkan
                  </button>
                )}
              </div>
            </form>

            <aside className="lg:col-span-5 bg-white border border-vowli-line rounded-card p-5 space-y-2 text-xs text-vowli-muted">
              <h2 className="text-sm font-bold text-vowli-ink">Catatan</h2>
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
          <section className="space-y-4">
            <div className="bg-white border border-vowli-line rounded-card p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">Daftar voucher</h2>
                  <p className="text-sm text-vowli-muted">
                    Kode promo yang bisa dipakai pelanggan saat membayar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetVoucherForm();
                    setVoucherDrawerOpen(true);
                  }}
                  className={STUDIO_BTN_GOLD}
                >
                  Buat voucher
                </button>
              </div>
              {vouchers.length === 0 ? (
                <p className="py-6 text-center text-sm text-vowli-muted">
                  Belum ada voucher. Tekan Buat voucher untuk membuat yang pertama.
                </p>
              ) : (
                <div className="divide-y divide-vowli-line text-sm">
                  {vouchers.map((v) => {
                    const expired =
                      v.expires_at !== null && new Date(v.expires_at).getTime() <= Date.now();
                    const exhausted = v.max_uses !== null && v.used_count >= v.max_uses;
                    return (
                      <div key={v.code} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-mono-tabular font-bold text-vowli-ink">
                            {v.code}{" "}
                            <span className="font-sans font-normal text-vowli-muted">
                              ·{" "}
                              {v.discount_type === "fixed"
                                ? formatRupiah(v.discount_value)
                                : `${v.discount_value}%`}
                            </span>{" "}
                            <span
                              className={`ml-1 px-1.5 py-0.5 rounded-md font-sans text-xs font-semibold ${
                                v.is_active
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-vowli-line/70 text-vowli-muted"
                              }`}
                            >
                              {v.is_active ? "Aktif" : "Mati"}
                            </span>
                          </div>
                          {v.description && (
                            <div className="text-xs text-vowli-muted truncate">{v.description}</div>
                          )}
                          <div className="text-xs text-vowli-muted">
                            {v.applicable_items.map(voucherItemLabel).join(", ")}
                            {v.expires_at ? ` · s/d ${isoToWibDate(v.expires_at)}` : ""}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2 max-w-xs">
                            {v.max_uses !== null && (
                              <div
                                role="progressbar"
                                aria-label={`Pemakaian ${v.code}`}
                                aria-valuemin={0}
                                aria-valuemax={v.max_uses}
                                aria-valuenow={Math.min(v.used_count, v.max_uses)}
                                className="flex-1 h-1.5 rounded-full bg-vowli-line overflow-hidden"
                              >
                                <div
                                  className={`h-full rounded-full ${exhausted ? "bg-vowli-warn" : "bg-vowli-gold"}`}
                                  style={{ width: `${Math.min(100, (v.used_count / v.max_uses) * 100)}%` }}
                                />
                              </div>
                            )}
                            <span className="vowli-num text-xs text-vowli-muted whitespace-nowrap">
                              {v.used_count} / {v.max_uses ?? "tanpa batas"}
                            </span>
                          </div>
                          {(expired || exhausted) && (
                            <div className="text-xs font-semibold text-amber-900">
                              {expired ? "Sudah lewat tanggal berlaku" : "Kuota pemakaian habis"}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => loadVoucherIntoForm(v)}
                            className="h-9 px-3 rounded-field border border-vowli-line text-xs font-semibold text-vowli-ink hover:border-vowli-ink cursor-pointer"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleVoucher(v.code, !v.is_active)}
                            className={`h-9 px-3 rounded-field text-xs font-semibold cursor-pointer ${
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
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <div className="bg-white border border-vowli-line rounded-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-vowli-ink">Katalog Tema Terdaftar</h2>
              <div className="divide-y divide-vowli-line text-sm">
                {themes.map((th) => (
                  <div
                    key={th.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-vowli-ink">{th.name}</div>
                      <div className="text-xs text-vowli-muted">
                        {th.id} · {th.min_tier.toUpperCase()}
                        {th.supports_3d ? " · 3D" : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={th.is_active}
                      aria-label={`Tampilkan tema ${th.name}`}
                      onClick={() => void handleToggleTheme(th.id, !th.is_active)}
                      className="vowli-ui shrink-0 inline-flex items-center gap-2 h-11 cursor-pointer"
                    >
                      <span
                        aria-hidden
                        className={`relative w-10 h-6 rounded-full transition-colors duration-150 ${
                          th.is_active ? "bg-vowli-ok" : "bg-vowli-border"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-150 ${
                            th.is_active ? "translate-x-4" : ""
                          }`}
                        />
                      </span>
                      <span className="text-xs font-semibold text-vowli-muted w-24 text-left">
                        {th.is_active ? "Ditampilkan" : "Disembunyikan"}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-vowli-line rounded-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-vowli-ink">Saldo Kuota Partner WO</h2>
              {initialResellers.length === 0 ? (
                <p className="text-xs text-vowli-muted">Belum ada partner WO terdaftar.</p>
              ) : (
                <div className="divide-y divide-vowli-line text-sm">
                  {initialResellers.map((wo) => (
                    <div
                      key={wo.user_id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-vowli-ink">{wo.brand_name}</div>
                        <div className="text-xs text-vowli-muted">{wo.wa_number || "-"}</div>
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

      <SlideOver
        open={inspectLog !== null}
        title="Detail notifikasi webhook"
        onClose={() => setInspectLog(null)}
      >
        {inspectLog && (
          <dl className="space-y-3 text-sm">
            {(
              [
                ["Referensi pesanan", inspectLog.gateway_ref || "(tanpa order_id)"],
                ["Penyedia", inspectLog.gateway_provider],
                ["Status event", inspectLog.event_status || "-"],
                ["Hasil pemrosesan", inspectLog.outcome],
                ["Tanda tangan", inspectLog.signature_valid ? "Valid" : "Ditolak"],
                ["Diterima", inspectLog.created_at],
                ["ID log", inspectLog.id],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="border-b border-vowli-line pb-2.5">
                <dt className="text-xs text-vowli-muted">{k}</dt>
                <dd className="font-mono-tabular font-semibold break-all">{v}</dd>
              </div>
            ))}
            <p className="text-xs text-vowli-muted">
              Hanya untuk dibaca. Kirim ulang webhook dilakukan dari dasbor penyedia pembayaran.
            </p>
          </dl>
        )}
      </SlideOver>

      <SlideOver
        open={voucherDrawerOpen}
        title={
          vouchers.some((v) => v.code === newCode.trim().toUpperCase())
            ? `Ubah voucher ${newCode.trim().toUpperCase()}`
            : "Buat voucher baru"
        }
        onClose={() => setVoucherDrawerOpen(false)}
      >
        <form
      onSubmit={(e) => {
        submitAttempt.current = true;
        void handleCreateVoucher(e);
      }}
      className="space-y-3"
    >

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-vowli-ink">Kode voucher</span>
        <input
          type="text"
          required
          maxLength={32}
          value={newCode}
          onChange={(e) => setNewCode(e.target.value.toUpperCase().replace(/\s/g, ""))}
          placeholder="contoh: HEMAT10"
          className="w-full rounded-control border border-vowli-line min-h-11 px-3 py-2 text-sm uppercase font-mono-tabular"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-vowli-ink">Keterangan (opsional)</span>
        <input
          type="text"
          maxLength={180}
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="contoh: Promo pameran pernikahan Desember"
          className="w-full rounded-control border border-vowli-line min-h-11 px-3 py-2 text-sm"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-vowli-ink">Jenis potongan</span>
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as "fixed" | "percent")}
            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm"
          >
            <option value="fixed">Rupiah (Rp)</option>
            <option value="percent">Persen (%)</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-vowli-ink">
            {newType === "fixed" ? "Besar potongan (Rp)" : "Besar potongan (%)"}
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={newType === "percent" ? 100 : undefined}
            value={newVal}
            onChange={(e) => setNewVal(Number(e.target.value) || 0)}
            className="w-full rounded-control border border-vowli-line min-h-11 px-3 py-2 text-sm tabular-nums"
          />
        </label>
      </div>

      <fieldset className="space-y-1">
        <legend className="text-xs font-semibold text-vowli-ink">Berlaku untuk</legend>
        <div className="flex flex-wrap gap-1.5">
          {VOUCHER_ITEM_OPTIONS.map((opt) => {
            const on = newItems.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`px-2.5 py-1.5 rounded-field border text-xs font-semibold cursor-pointer ${
                  on
                    ? "bg-vowli-ink text-white border-vowli-ink"
                    : "bg-white text-vowli-muted border-vowli-line"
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
          <span className="text-xs font-semibold text-vowli-ink">Batas pemakaian</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={newMaxUses}
            onChange={(e) =>
              setNewMaxUses(e.target.value === "" ? "" : Number(e.target.value) || 1)
            }
            placeholder="Kosong = tanpa batas"
            className="w-full rounded-control border border-vowli-line min-h-11 px-3 py-2 text-sm tabular-nums"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-vowli-ink">Berlaku sampai</span>
          <input
            type="date"
            value={newExpiresOn}
            onChange={(e) => setNewExpiresOn(e.target.value)}
            className="w-full rounded-control border border-vowli-line min-h-11 px-3 py-2 text-sm"
          />
        </label>
      </div>
      <p className="text-xs text-vowli-muted">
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
          className={`flex-1 ${STUDIO_BTN_PRIMARY}`}
        >
          {voucherBusy ? "Menyimpan…" : "Simpan Voucher"}
        </button>
        {(newCode || newDesc) && !voucherBusy && (
          <button
            type="button"
            onClick={resetVoucherForm}
            className={STUDIO_BTN_SECONDARY}
          >
            Kosongkan
          </button>
        )}
      </div>
    </form>
      </SlideOver>
    </div>
  );
}

function SlideOver({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>("input,select,button,textarea")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-vowli-ink/40" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col"
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-vowli-line shrink-0">
          <h2 className="text-base font-bold truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="vowli-ui w-11 h-11 -mr-2 grid place-items-center rounded-control hover:bg-vowli-canvas cursor-pointer"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
