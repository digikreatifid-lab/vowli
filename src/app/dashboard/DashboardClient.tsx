"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { VowliMark } from "@/components/brand/VowliLogo";
import { HandoverButton } from "@/app/dashboard/HandoverButton";
import {
  STUDIO_BTN_GOLD,
  STUDIO_BTN_PRIMARY,
  STUDIO_BTN_SECONDARY,
  StudioTopBar,
} from "@/components/studio/StudioTopBar";
import type { CountryCode } from "@/lib/countryProfiles";
import { authPrefix } from "@/lib/i18n/auth";
import { formatDashDate, makeDashT } from "@/lib/i18n/dashboard";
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
  tier: "lite" | "pro" | "gold";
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
  handedOver?: DashboardHandedOverItem[];
  prices?: PriceTable;
  /** Negara akun. Kosong atau id = Indonesia. */
  country?: CountryCode;
  /** Nomor WhatsApp dukungan (digit) untuk perpanjangan akun luar negeri. */
  supportWa?: string;
}

export interface DashboardHandedOverItem {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "active" | "expired";
  expires_at: string | null;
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
  handedOver = [],
  prices = DEFAULT_PRICE_TABLE,
  country,
  supportWa = "",
}: DashboardClientProps) {
  const router = useRouter();
  const t = makeDashT(country);
  const intl = !!country && country !== "id";
  const prefix = authPrefix(country);
  const fmtDate = (iso: string) => formatDashDate(iso, country) ?? formatIndonesianDateLong(iso);
  const waRenewHref = `https://wa.me/${supportWa}?text=${encodeURIComponent("Hello Vowli, I would like to renew my invitation.")}`;
  const [items, setItems] = useState<DashboardSummaryItem[]>(initialInvitations);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
        body: JSON.stringify({ bride_nick: "Wulan", groom_nick: "Brian", ...(intl ? { country } : {}) }),
      });

      if (!res.ok) {
        setNotice(t("Gagal membuat draf undangan baru. Silakan coba lagi."));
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
      setNotice(t("Draf undangan berhasil dihapus."));
      return;
    }

    const res = await fetch(`/api/invitations/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      setNotice(t("Draf undangan berhasil dihapus."));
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

    if (intl) {
      window.open(waRenewHref, "_blank", "noopener,noreferrer");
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


  async function handleCopyLink(inv: DashboardSummaryItem) {
    try {
      await navigator.clipboard.writeText(`https://vowli.art/${inv.slug}`);
      setCopiedId(inv.id);
      window.setTimeout(() => setCopiedId((c) => (c === inv.id ? null : c)), 1800);
    } catch {
      setNotice(t("Tautan tidak bisa disalin otomatis. Salin manual dari alamat di kartu."));
    }
  }

  const activeCount = items.filter((i) => i.status === "active").length;
  const draftCount = items.filter((i) => i.status === "draft").length;
  const expiredCount = items.filter((i) => i.status === "expired").length;
  const firstName = userName.trim().split(/\s+/)[0] || t("Anda");
  const summary = [
    activeCount ? t("{n} aktif", { n: activeCount }) : null,
    draftCount ? t("{n} draf", { n: draftCount }) : null,
    expiredCount ? t("{n} kedaluwarsa", { n: expiredCount }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="vowli-ui min-h-screen flex flex-col bg-vowli-canvas text-vowli-ink">
      <StudioTopBar
        title={t("Dashboard")}
        subtitle={mode === "local" ? "Mode Studio Lokal" : userName}
        actions={
          <>
            {userRole === "admin" && (
              <Link href="/admin" className="h-9 px-3 inline-flex items-center rounded-control bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937] transition-colors duration-150">
                Panel Admin
              </Link>
            )}
            {!intl && (
            <Link
              href="/reseller"
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-control border border-vowli-line text-sm font-semibold hover:bg-white transition-colors duration-150"
            >
              Portal WO
              {woQuotaBalance !== null && (
                <span className="vowli-num h-5 min-w-5 px-1.5 inline-flex items-center justify-center rounded-pill bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  {woQuotaBalance}
                </span>
              )}
            </Link>
            )}
            {mode === "cloud" ? (
              <form action="/auth/logout" method="POST">
                <button
                  type="submit"
                  className="h-9 px-3 rounded-control text-sm font-semibold text-vowli-muted hover:text-vowli-ink hover:bg-white cursor-pointer transition-colors duration-150"
                >
                  {t("Keluar")}
                </button>
              </form>
            ) : (
              <Link href="/login" className="h-9 px-3 inline-flex items-center rounded-control border border-vowli-line text-sm font-semibold hover:bg-white">
                Hubungkan Akun
              </Link>
            )}
          </>
        }
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 sm:py-10 space-y-8">
        {mode === "local" && (
          <div className="rounded-card bg-vowli-gate border border-vowli-gate-line px-4 py-3 text-sm text-amber-950">
            <strong>Pratinjau Studio Lokal.</strong> Builder, kompresi foto, dan simpan otomatis berjalan di penyimpanan browser ini.
          </div>
        )}

        {notice && (
          <div role="status" className="rounded-control bg-vowli-ink text-white text-sm px-4 py-3 flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-white/70 hover:text-white font-semibold cursor-pointer">
              Tutup
            </button>
          </div>
        )}

        {/* Header aksi tunggal */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t("Halo, {name}", { name: firstName })}</h1>
            <p className="vowli-num text-sm text-vowli-muted mt-1.5">
              {items.length === 0 ? t("Belum ada undangan. Mulai dari yang pertama.") : summary}
            </p>
          </div>
          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateNewInvitation()}
            className={STUDIO_BTN_PRIMARY}
          >
            {creating ? t("Menyiapkan...") : t("+ Buat Undangan Baru")}
          </button>
        </section>

        {items.length === 0 ? (
          <section className="rounded-card border border-dashed border-vowli-border bg-white px-6 py-14 text-center">
            <VowliMark size={44} className="mx-auto" />
            <h2 className="text-lg font-semibold mt-4">{t("Undangan pertama Anda dimulai dari satu tema")}</h2>
            <p className="text-sm text-vowli-muted mt-1.5 max-w-sm mx-auto">
              {t("Susun gratis dan lihat pratinjaunya di HP. Anda baru membayar saat siap disebar.")}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <button type="button" disabled={creating} onClick={() => void handleCreateNewInvitation()} className={STUDIO_BTN_PRIMARY}>
                {creating ? t("Menyiapkan...") : t("Buat undangan pertama")}
              </button>
              <Link href={intl ? `${prefix}/#themes` : "/#tema"} className={STUDIO_BTN_SECONDARY}>
                {t("Lihat koleksi tema")}
              </Link>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((inv) => {
              const isActive = inv.status === "active";
              const isExpired = inv.status === "expired";
              const isDraft = inv.status === "draft";
              const renewCost = inv.tier === "lite" ? prices.RENEW_LITE_IDR : prices.RENEW_PRO_IDR;
              const initials = inv.title
                .split(/\s*&\s*/)
                .map((n) => n.trim()[0] ?? "")
                .join(" & ");
              const builderHref = `/builder/${encodeURIComponent(inv.id)}`;

              return (
                <article key={inv.id} className="bg-white rounded-card border border-vowli-line shadow-sm flex flex-col overflow-hidden">
                  <div className={`relative h-28 flex items-center justify-center bg-vowli-ivory border-b border-vowli-border ${isExpired ? "opacity-70" : ""}`}>
                    <span className="font-editorial text-4xl font-semibold text-vowli-ink/80" aria-hidden="true">
                      {initials}
                    </span>
                    <span className="absolute top-3 left-3 h-6 px-2.5 inline-flex items-center rounded-pill bg-white/90 border border-vowli-border text-xs font-semibold">
                      {inv.is_whitelabel ? "White-Label WO" : inv.tier === "gold" ? "Gold" : inv.tier === "pro" ? "Pro" : "Lite"}
                    </span>
                  </div>

                  <div className="p-5 flex flex-col gap-4 grow">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-semibold truncate">{inv.title}</h2>
                        <span
                          className={`shrink-0 h-6 px-2.5 inline-flex items-center rounded-pill text-xs font-semibold border ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : isExpired
                                ? "bg-gray-100 text-gray-600 border-gray-200"
                                : "bg-vowli-gate text-amber-900 border-vowli-gate-line"
                          }`}
                        >
                          {isActive ? t("Aktif") : isExpired ? t("Kedaluwarsa") : t("Draft")}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <span className="vowli-num text-sm text-vowli-muted truncate">vowli.art/{inv.slug}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(inv)}
                          className="shrink-0 h-7 px-2 rounded-field border border-vowli-line text-xs font-semibold text-vowli-muted hover:text-vowli-ink hover:border-vowli-ink cursor-pointer transition-colors duration-150"
                          aria-label={t("Salin tautan {slug}", { slug: inv.slug })}
                        >
                          {copiedId === inv.id ? t("Tersalin") : t("Salin")}
                        </button>
                      </div>

                      <p className="text-sm text-vowli-muted">
                        {isActive && inv.expires_at ? (
                          <>
                            {t("Aktif sampai")}{" "}
                            <strong className="vowli-num text-vowli-ink">{fmtDate(inv.expires_at.slice(0, 10))}</strong>
                          </>
                        ) : isExpired ? (
                          inv.media_purged_at
                            ? t("Masa aktif berakhir lebih dari 45 hari lalu. Unggah ulang foto setelah memperpanjang.")
                            : t("Masa aktif berakhir. Perpanjang dalam 45 hari agar foto tetap utuh.")
                        ) : (
                          t("Pesan WhatsApp dan buku tamu terbuka setelah pembayaran.")
                        )}
                      </p>
                    </div>

                    {isExpired && (
                      <div className="rounded-control bg-vowli-gate border border-vowli-gate-line px-3 py-2.5 text-sm text-amber-950">
                        {intl ? (
                          <a href={waRenewHref} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                            {t("Perpanjang lewat WhatsApp untuk 365 hari lagi.")}
                          </a>
                        ) : (
                          <>Perpanjang <span className="vowli-num font-semibold">{formatRupiah(renewCost)}</span> untuk 365 hari lagi.</>
                        )}
                      </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-vowli-line space-y-2">
                      {isDraft && (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <Link href={builderHref} className={STUDIO_BTN_PRIMARY}>
                              {t("Lanjutkan Edit")}
                            </Link>
                            <Link href={`${builderHref}?tab=8`} className={STUDIO_BTN_GOLD}>
                              {intl ? t("Aktifkan") : "Aktifkan (QRIS)"}
                            </Link>
                          </div>
                          {confirmDeleteId === inv.id ? (
                            <div className="flex items-center justify-between gap-2 rounded-control bg-red-50 border border-red-200 px-3 py-2 text-sm">
                              <span className="text-red-800">{t("Hapus draf ini?")}</span>
                              <span className="flex items-center gap-1.5">
                                <button type="button" onClick={() => setConfirmDeleteId(null)} className="h-8 px-3 rounded-field text-sm font-semibold hover:bg-white cursor-pointer">
                                  {t("Batal")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteId(null);
                                    void handleDeleteDraft(inv.id);
                                  }}
                                  className="h-8 px-3 rounded-field bg-vowli-err text-white text-sm font-semibold cursor-pointer"
                                >
                                  {t("Hapus")}
                                </button>
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inv.id)}
                              className="h-9 w-full rounded-field text-sm font-semibold text-vowli-err hover:bg-red-50 cursor-pointer transition-colors duration-150"
                            >
                              {t("Hapus draf")}
                            </button>
                          )}
                        </>
                      )}

                      {isActive && (
                        <>
                          <div className="grid grid-cols-3 gap-2">
                            <Link href={builderHref} className={`${STUDIO_BTN_PRIMARY} !px-2`}>
                              {t("Edit Builder")}
                            </Link>
                            <Link href={`${builderHref}?tab=8`} className={`${STUDIO_BTN_SECONDARY} !px-2`}>
                              {t("Sebar WA")}
                            </Link>
                            <Link href={`${builderHref}?tab=9`} className={`${STUDIO_BTN_SECONDARY} !px-2`}>
                              {t("Buku Tamu")}
                            </Link>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                            <Link href={`/${encodeURIComponent(inv.slug)}`} className="h-9 inline-flex items-center text-sm font-semibold text-vowli-royal hover:underline">
                              {t("Lihat live")}
                            </Link>
                            {inv.has_qr_checkin && inv.checkin_key && (
                              <Link
                                href={`/scan/${encodeURIComponent(inv.id)}?key=${encodeURIComponent(inv.checkin_key)}`}
                                className="h-9 inline-flex items-center text-sm font-semibold text-vowli-royal hover:underline"
                              >
                                {t("Meja QR")}
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleExtendOneYear(inv)}
                              title={intl ? undefined : `Perpanjang 365 hari (${formatRupiah(renewCost)})`}
                              className="h-9 ml-auto text-sm font-semibold text-vowli-muted hover:text-vowli-ink cursor-pointer"
                            >
                              {t("Perpanjang +1 Thn")}
                            </button>
                          </div>
                          {mode === "cloud" && inv.is_whitelabel && woQuotaBalance !== null && (
                            <HandoverButton
                              invitationId={inv.id}
                              title={inv.title}
                              onDone={() => router.refresh()}
                            />
                          )}
                        </>
                      )}

                      {isExpired && (
                        <button type="button" onClick={() => void handleExtendOneYear(inv)} className={`${STUDIO_BTN_GOLD} w-full`}>
                          {t("Aktifkan Kembali (+1 Thn)")}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {handedOver.length > 0 && (
          <section aria-labelledby="serah-klien" className="space-y-3">
            <div>
              <h2 id="serah-klien" className="text-lg font-bold tracking-tight">Diserahkan ke klien</h2>
              <p className="text-sm text-vowli-muted mt-0.5">
                Klien mengelola undangannya sendiri. Jika klien kesulitan, Anda bisa membantu mengeditnya lewat tombol Bantu edit.
              </p>
            </div>
            <ul className="rounded-card bg-white border border-vowli-line divide-y divide-vowli-line">
              {handedOver.map((h) => (
                <li key={h.id} className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-semibold">{h.title}</span>
                  <Link href={`/${encodeURIComponent(h.slug)}`} className="vowli-num text-sm text-vowli-royal hover:underline">
                    vowli.art/{h.slug}
                  </Link>
                  <span className="ml-auto text-sm text-vowli-muted">
                    {h.status === "active" && h.expires_at
                      ? `Aktif sampai ${formatIndonesianDateLong(h.expires_at.slice(0, 10))}`
                      : h.status === "expired"
                        ? "Masa aktif berakhir"
                        : "Draf"}
                  </span>
                  <Link
                    href={`/builder/${encodeURIComponent(h.id)}`}
                    className="h-9 inline-flex items-center px-4 rounded-pill border border-vowli-border bg-white text-sm font-semibold hover:border-vowli-ink transition-colors"
                  >
                    Bantu edit
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
