"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEFAULT_PRICE_TABLE, type PriceTable } from "@/lib/payments/priceTable";
import { formatCoupleNickTitle, formatIndonesianDateLong, formatRupiah } from "@/lib/format";
import {
  createNewLocalInvitation,
  loadLocalInvitations,
  saveLocalInvitations,
  type StudioInvitationRecord,
} from "@/lib/studio/localStore";

export interface DashboardSummaryItem {
  id: string;
  title: string;
  slug: string;
  theme_id: string;
  tier: "lite" | "pro";
  status: "draft" | "active" | "expired";
  is_whitelabel: boolean;
  has_qr_checkin?: boolean;
  checkin_key?: string | null;
  media_purged_at?: string | null;
  expires_at: string | null;
  renewal_count: number;
  updated_at: string;
}

interface DashboardClientProps {
  mode: "cloud" | "local";
  userName: string;
  userRole: "user" | "reseller" | "admin";
  woQuotaBalance: number | null;
  initialInvitations: DashboardSummaryItem[];
  prices?: PriceTable;
}

function mapRecordToSummary(rec: StudioInvitationRecord): DashboardSummaryItem {
  return {
    id: rec.id,
    title: formatCoupleNickTitle(rec.content_json.couple, rec.content_json.couple_order),
    slug: rec.slug,
    theme_id: rec.theme_id,
    tier: rec.tier,
    status: rec.status,
    is_whitelabel: rec.is_whitelabel,
    has_qr_checkin: rec.has_qr_checkin,
    checkin_key: rec.has_qr_checkin ? "550e8400-e29b-41d4-a716-446655440099" : null,
    media_purged_at: null,
    expires_at: rec.expires_at,
    renewal_count: rec.renewal_count,
    updated_at: rec.updated_at,
  };
}

export function DashboardClient({
  mode,
  userName,
  userRole,
  woQuotaBalance,
  initialInvitations,
  prices = DEFAULT_PRICE_TABLE,
}: DashboardClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<DashboardSummaryItem[]>(initialInvitations);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (mode === "local") {
      const localList = loadLocalInvitations();
      setItems(localList.map(mapRecordToSummary));
    }
  }, [mode]);

  async function handleCreateNewInvitation() {
    setCreating(true);
    try {
      if (mode === "local") {
        const created = createNewLocalInvitation();
        router.push(`/builder/${encodeURIComponent(created.id)}`);
        return;
      }

      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bride_nick: "Wulan", groom_nick: "Brian" }),
      });

      if (!res.ok) {
        setNotice("Gagal membuat draf undangan baru. Silakan coba lagi.");
        return;
      }

      const json = (await res.json()) as { invitation: { id: string } };
      router.push(`/builder/${encodeURIComponent(json.invitation.id)}`);
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteDraft(id: string) {
    if (mode === "local") {
      const filtered = loadLocalInvitations().filter((x) => x.id !== id);
      saveLocalInvitations(filtered);
      setItems(filtered.map(mapRecordToSummary));
      setNotice("Draf undangan berhasil dihapus.");
      return;
    }

    const res = await fetch(`/api/invitations/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      setNotice("Draf undangan berhasil dihapus.");
    }
  }

  async function handleExtendOneYear(item: DashboardSummaryItem) {
    if (mode === "local") {
      const list = loadLocalInvitations();
      const updated = list.map((rec) => {
        if (rec.id !== item.id) return rec;
        const baseTime = rec.expires_at
          ? Math.max(Date.now(), new Date(rec.expires_at).getTime())
          : Date.now();
        const extendedIso = new Date(baseTime + 365 * 86_400_000).toISOString();
        return {
          ...rec,
          status: "active" as const,
          expires_at: extendedIso,
          renewal_count: rec.renewal_count + 1,
        };
      });
      saveLocalInvitations(updated);
      setItems(updated.map(mapRecordToSummary));
      setNotice(`Masa aktif ${item.title} diperpanjang +1 tahun (simulasi lokal).`);
      return;
    }

    const res = await fetch("/api/checkout/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        item_type: "renew_1y",
        invitation_id: item.id,
        payment_method: "qris",
      }),
    });

    const json = (await res.json().catch(() => ({}))) as {
      paymentUrl?: string;
      error?: { message?: string };
    };

    if (res.ok && json.paymentUrl) {
      window.location.href = json.paymentUrl;
      return;
    }

    router.push(`/builder/${encodeURIComponent(item.id)}?tab=8&intent=renew`);
  }

  const activeCount = items.filter((i) => i.status === "active").length;
  const draftCount = items.filter((i) => i.status === "draft").length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0"
            >
              V
            </Link>
            <div className="truncate">
              <div className="text-sm font-bold text-slate-900 truncate">Dashboard Undangan</div>
              <div className="text-[11px] text-slate-500 truncate">
                {userName} · {mode === "local" ? "Mode Studio Lokal" : "Akun Terhubung"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {userRole === "admin" && (
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
              >
                Panel Admin
              </Link>
            )}
            <Link
              href="/reseller"
              className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
            >
              Portal WO{woQuotaBalance !== null ? ` (${woQuotaBalance})` : ""}
            </Link>

            {mode === "cloud" ? (
              <form action="/auth/logout" method="POST">
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Keluar
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-slate-400"
              >
                Hubungkan Akun
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">
        {mode === "local" && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
            <div>
              <span className="font-bold">Pratinjau Studio Lokal: </span>
              <span>
                Seluruh fitur 9-Tab Builder, kompresi WebP &lt; 300 KB, batas 15 foto galeri, dan
                auto-save aktif di penyimpanan lokal browser Anda.
              </span>
            </div>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-slate-900 text-white text-xs font-medium flex items-center justify-between gap-3"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-slate-300 hover:text-white cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Header Action Card */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900">Kelola Semua Undangan Anda</h1>
            <p className="text-xs text-slate-500">
              Buat beberapa undangan dalam satu akun, buka Studio Builder 9-Tab, atau perpanjang
              masa aktif +1 tahun tanpa menyusun ulang.
            </p>
          </div>

          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateNewInvitation()}
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
          >
            {creating ? "Menyiapkan..." : "+ Buat Undangan Baru"}
          </button>
        </section>

        {/* KPI Strip */}
        <section className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-[11px] font-medium text-slate-500">Total Undangan</div>
            <div className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
              {items.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-[11px] font-medium text-slate-500">Status Aktif (1 Tahun)</div>
            <div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">
              {activeCount}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-[11px] font-medium text-slate-500">Draf Belum Dibayar</div>
            <div className="text-2xl font-bold tabular-nums text-amber-700 mt-1">
              {draftCount}
            </div>
          </div>
        </section>

        {/* Daftar Kartu Undangan */}
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <div className="text-sm font-bold text-slate-900">Belum ada undangan</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Tekan tombol <strong>+ Buat Undangan Baru</strong> di kanan atas untuk mulai menyusun
              draf pertama Anda secara gratis.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((inv) => {
              const isActive = inv.status === "active";
              const isExpired = inv.status === "expired";
              const renewCost =
                inv.tier === "lite" ? prices.RENEW_LITE_IDR : prices.RENEW_PRO_IDR;

              return (
                <article
                  key={inv.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-5 shadow-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-bold text-slate-900 truncate">{inv.title}</h2>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : isExpired
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {isActive ? "Aktif · 1 Thn" : isExpired ? "Kedaluwarsa" : "Draft"}
                      </span>
                    </div>

                    <div className="font-mono-tabular text-xs text-slate-500 truncate">
                      vowli.art/{inv.slug}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold uppercase">
                        {inv.is_whitelabel ? "WO White-Label" : `Paket ${inv.tier}`}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                        {inv.theme_id}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 pt-1">
                      {isActive && inv.expires_at ? (
                        <>
                          Berlaku s/d{" "}
                          <strong className="text-slate-800">
                            {formatIndonesianDateLong(inv.expires_at.slice(0, 10))}
                          </strong>
                        </>
                      ) : isExpired ? (
                        inv.media_purged_at
                          ? "Masa aktif berakhir (>45 hari) — unggah ulang media setelah perpanjangan"
                          : "Masa aktif berakhir — perpanjang dalam 45 hari agar media tetap utuh"
                      ) : (
                        "Generator Pesan WA & Buku Tamu terkunci hingga pembayaran selesai"
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    <Link
                      href={`/builder/${encodeURIComponent(inv.id)}`}
                      className="flex-1 text-center px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
                    >
                      Buka Builder
                    </Link>

                    {isActive && (
                      <Link
                        href={`/${encodeURIComponent(inv.slug)}`}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition"
                      >
                        Lihat Live
                      </Link>
                    )}

                    {isActive && inv.has_qr_checkin && inv.checkin_key && (
                      <Link
                        href={`/scan/${encodeURIComponent(inv.id)}?key=${encodeURIComponent(inv.checkin_key)}`}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
                      >
                        Meja QR
                      </Link>
                    )}

                    {isActive || isExpired ? (
                      <button
                        type="button"
                        onClick={() => void handleExtendOneYear(inv)}
                        title={`Perpanjang 365 hari (${formatRupiah(renewCost)})`}
                        className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
                      >
                        Perpanjang +1 Thn
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleDeleteDraft(inv.id)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
