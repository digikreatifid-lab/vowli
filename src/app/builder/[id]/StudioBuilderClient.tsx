"use client";

import { trackPixel } from "@/lib/analytics/metaPixel";
import { isManualPaymentMode } from "@/lib/payments/mode";
import {
  DEFAULT_PRICE_TABLE,
  type PriceTable,
} from "@/lib/payments/priceTable";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  LIFECYCLE_LIMITS,
  MEDIA_LIMITS,
  PRICING,
  QUOTE_BANK,
  RELIGION_LABELS,
  SECTION_LABELS,
  TIMEZONE_OFFSETS,
  WA_PRESET_LABELS,
  WA_PRESETS,
} from "@/lib/constants";
import {
  buildWhatsAppBroadcastMessage,
  formatCoupleNickTitle,
  formatRupiah,
} from "@/lib/format";
import { validateGalleryCapacity } from "@/lib/media/compress";
import {
  uploadInvitationPhotoClient,
  type InvitationImageSlot,
} from "@/lib/media/uploadClient";
import {
  clearDraftBackup,
  loadLocalInvitations,
  readDraftBackup,
  saveLocalInvitations,
  type LocalDraftBackup,
  type StudioGuestItem,
  type StudioRsvpItem,
} from "@/lib/studio/localStore";
import { useInvitationAutosave } from "@/lib/studio/useAutosave";
import {
  detectVideoAspectFromUrl,
  extractYoutubeId,
  parseBulkGuestNames,
  sanitizeSlug,
  TURUT_MENGUNDANG_MAX_PER_SIDE,
} from "@/lib/validators";
import { getThemeDefinition, THEME_LIST } from "@/themes/registry";
import type {
  CoupleOrder,
  InvitationContentJSON,
  InvitationSections,
  InvitationStatus,
  InvitationTier,
  LoveStoryAspect,
  PaymentMethodCode,
  ReligionCategory,
  TimezoneCode,
  TurutMengundang,
  VideoAspect,
  WaPresetId,
} from "@/types/invitation";

interface StudioBuilderClientProps {
  invitationId: string;
  mode: "cloud" | "local";
  r2Configured: boolean;
  initialSlug: string;
  initialPreviewToken: string;
  initialTier: InvitationTier;
  initialStatus: InvitationStatus;
  initialPublishedAt: string | null;
  initialExpiresAt: string | null;
  initialUpdatedAt: string;
  initialIsWhitelabel: boolean;
  initialWoBrandName: string;
  initialWoContact: string;
  initialContent: InvitationContentJSON;
  initialGuests: StudioGuestItem[];
  initialRsvps: StudioRsvpItem[];
  initialTab?: number;
  requestedThemeOverride?: string;
  /** Harga aktif dari /admin → Harga. */
  prices?: PriceTable;
}

/**
 * Langkah pengisian (gaya wizard mobile-first). Tiap langkah memuat satu atau lebih
 * bagian editor lama (tab 1–9) yang ditampilkan berurutan di satu layar.
 */
const BUILDER_STEPS: ReadonlyArray<{
  num: number;
  title: string;
  short: string;
  hint: string;
  tabs: ReadonlyArray<number>;
}> = [
  {
    num: 1,
    title: "Nama, Tanggal & Tema",
    short: "Dasar",
    hint: "Isi nama kalian, tanggal, pilih tema, dan foto sampul.",
    tabs: [1],
  },
  {
    num: 2,
    title: "Profil Mempelai & Ayat",
    short: "Mempelai",
    hint: "Nama lengkap, orang tua, dan kutipan pembuka.",
    tabs: [3, 2],
  },
  {
    num: 3,
    title: "Acara & Lokasi",
    short: "Acara",
    hint: "Akad, resepsi, lokasi Google Maps, dan siaran langsung.",
    tabs: [4],
  },
  {
    num: 4,
    title: "Foto & Cerita",
    short: "Foto",
    hint: "Galeri, video prewedding, dan kisah cinta (boleh dilewati).",
    tabs: [6, 5],
  },
  {
    num: 5,
    title: "Amplop Digital & Kado",
    short: "Kado",
    hint: "Rekening, e-wallet, atau alamat kado (boleh dilewati).",
    tabs: [7],
  },
  {
    num: 6,
    title: "Aktifkan & Bagikan",
    short: "Bagikan",
    hint: "Aktifkan undangan, kirim lewat WhatsApp, dan pantau RSVP.",
    tabs: [8, 9],
  },
];

function stepForTab(tab: number): number {
  const found = BUILDER_STEPS.find((st) => st.tabs.includes(tab));
  return found ? found.num : 1;
}

export function StudioBuilderClient({
  invitationId,
  mode,
  r2Configured,
  initialSlug,
  initialPreviewToken,
  initialTier,
  initialStatus,
  initialPublishedAt,
  initialExpiresAt,
  initialUpdatedAt,
  initialIsWhitelabel,
  initialWoBrandName,
  initialWoContact,
  initialContent,
  initialGuests,
  initialRsvps,
  initialTab = 1,
  requestedThemeOverride,
  prices = DEFAULT_PRICE_TABLE,
}: StudioBuilderClientProps) {
  const [studioView, setStudioView] = useState<"builder" | "full" | "json">(
    "builder",
  );
  const [step, setStep] = useState<number>(
    stepForTab(Math.min(9, Math.max(1, initialTab))),
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const currentStep = BUILDER_STEPS[step - 1] ?? BUILDER_STEPS[0]!;
  const showTab = (n: number) => currentStep.tabs.includes(n);
  const goToStep = (n: number) => {
    setStep(Math.min(BUILDER_STEPS.length, Math.max(1, n)));
    if (typeof window !== "undefined")
      window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const [slug, setSlug] = useState<string>(initialSlug);
  const [previewToken, setPreviewToken] = useState<string>(initialPreviewToken);
  const [tier, setTier] = useState<InvitationTier>(initialTier);
  const [status, setStatus] = useState<InvitationStatus>(initialStatus);
  const [publishedAt, setPublishedAt] = useState<string | null>(
    initialPublishedAt,
  );
  const [expiresAt, setExpiresAt] = useState<string | null>(initialExpiresAt);
  const [content, setContent] = useState<InvitationContentJSON>(() =>
    requestedThemeOverride
      ? { ...initialContent, theme_id: requestedThemeOverride }
      : initialContent,
  );

  const [guests, setGuests] = useState<StudioGuestItem[]>(initialGuests);
  const [rsvps, setRsvps] = useState<StudioRsvpItem[]>(initialRsvps);
  const [guestToPreview, setGuestToPreview] = useState(
    "Bapak Hendra & Keluarga",
  );
  const [forceOpenCover, setForceOpenCover] = useState(false);

  const [bulkGuestRaw, setBulkGuestRaw] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>("qris");
  const [selectedBumpQr, setSelectedBumpQr] = useState(false);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherApplied, setVoucherApplied] = useState(false);
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherChecking, setVoucherChecking] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [recoveryBackup, setRecoveryBackup] = useState<LocalDraftBackup | null>(
    null,
  );
  const [hydratedLocal, setHydratedLocal] = useState(mode === "cloud");

  // Muat record dari localStore saat mode lokal
  useEffect(() => {
    if (mode !== "local") return;
    const list = loadLocalInvitations();
    const found = list.find((item) => item.id === invitationId) ?? list[0];
    if (found) {
      setSlug(found.slug);
      setTier(found.tier);
      setStatus(found.status);
      setPublishedAt(found.published_at);
      setExpiresAt(found.expires_at);
      setContent(
        requestedThemeOverride
          ? { ...found.content_json, theme_id: requestedThemeOverride }
          : found.content_json,
      );
      setGuests(found.guests);
      setRsvps(found.rsvps);
    }
    setHydratedLocal(true);
  }, [invitationId, mode, requestedThemeOverride]);

  // Deteksi cadangan lokal yang lebih baru daripada data server
  useEffect(() => {
    if (mode !== "cloud") return;
    const backup = readDraftBackup(invitationId);
    if (!backup) return;
    const backupMs = new Date(backup.saved_at).getTime();
    const serverMs = new Date(initialUpdatedAt).getTime();
    if (
      !Number.isNaN(backupMs) &&
      !Number.isNaN(serverMs) &&
      backupMs > serverMs + 3000
    ) {
      setRecoveryBackup(backup);
    }
  }, [initialUpdatedAt, invitationId, mode]);

  const { saveStatus, errorMessage: autosaveError } = useInvitationAutosave({
    invitationId,
    mode,
    slug,
    themeId: content.theme_id,
    content,
    enabled: hydratedLocal,
  });

  function showToast(msg: string) {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  }

  function persistLocalGuestsAndRsvps(
    nextGuests: StudioGuestItem[],
    nextRsvps: StudioRsvpItem[],
  ) {
    if (mode !== "local") return;
    const list = loadLocalInvitations();
    saveLocalInvitations(
      list.map((rec) =>
        rec.id === invitationId
          ? { ...rec, guests: nextGuests, rsvps: nextRsvps }
          : rec,
      ),
    );
  }

  const isSlugLocked =
    publishedAt !== null || status === "active" || status === "expired";

  const isCoupleFullNameLocked = useMemo(() => {
    if (!publishedAt) return false;
    const pubMs = new Date(publishedAt).getTime();
    if (Number.isNaN(pubMs)) return false;
    const graceMs = LIFECYCLE_LIMITS.COUPLE_NAME_EDIT_GRACE_DAYS * 86_400_000;
    return Date.now() > pubMs + graceMs;
  }, [publishedAt]);

  const coupleTitle = useMemo(
    () => formatCoupleNickTitle(content.couple, content.couple_order),
    [content.couple, content.couple_order],
  );

  const selectedTheme = useMemo(
    () => getThemeDefinition(content.theme_id),
    [content.theme_id],
  );
  const SelectedThemeComponent = selectedTheme.Component;

  const cloudUploadEnabled = mode === "cloud" && r2Configured;

  // Upload foto satu slot (Sampul, Penutup, Ayat, Mempelai, Love Story, QRIS)
  async function handleSingleImageUpload(
    file: File | undefined,
    slot: Exclude<InvitationImageSlot, "gallery">,
    applyUrl: (url: string) => void,
    slotLabel: string,
  ) {
    if (!file) return;
    setUploadingSlot(slot);
    try {
      const uploaded = await uploadInvitationPhotoClient({
        file,
        invitationId,
        slot,
        cloudUploadEnabled,
      });
      applyUrl(uploaded.url);
      const kb = Math.max(1, Math.round(uploaded.byteSize / 1024));
      showToast(`Foto ${slotLabel} dikompresi ke WebP (${kb} KB)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploadingSlot(null);
    }
  }

  // Upload banyak foto galeri sekaligus (batas keras 15 foto!)
  async function handleGalleryFilesSelected(
    fileList: FileList | null,
    inputEl: HTMLInputElement,
  ) {
    if (!fileList || fileList.length === 0) return;
    const incomingFiles = Array.from(fileList);
    inputEl.value = "";

    const capacityCheck = validateGalleryCapacity({
      existingCount: content.gallery.photos.length,
      incomingCount: incomingFiles.length,
    });

    if (!capacityCheck.ok) {
      showToast(capacityCheck.message);
      return;
    }

    setUploadingSlot("gallery");
    try {
      const uploadedUrls: string[] = [];
      for (let idx = 0; idx < incomingFiles.length; idx += 1) {
        const file = incomingFiles[idx];
        if (!file) continue;
        const uploaded = await uploadInvitationPhotoClient({
          file,
          invitationId,
          slot: "gallery",
          cloudUploadEnabled,
          pendingGalleryCount: idx,
        });
        uploadedUrls.push(uploaded.url);
      }

      setContent((prev) => ({
        ...prev,
        gallery: {
          ...prev.gallery,
          photos: [...prev.gallery.photos, ...uploadedUrls].slice(
            0,
            MEDIA_LIMITS.MAX_GALLERY_PHOTOS,
          ),
        },
      }));

      showToast(
        `${uploadedUrls.length} foto galeri berhasil dikompresi & ditambahkan`,
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengunggah foto galeri.",
      );
    } finally {
      setUploadingSlot(null);
    }
  }

  // Checklist Pra-Publikasi
  const prePublishChecks = useMemo(() => {
    const hasNamesAndDate = Boolean(
      content.couple.bride.nick.trim() &&
      content.couple.groom.nick.trim() &&
      content.hero_date,
    );
    const hasCoverPhoto = Boolean(content.cover.photo_url);
    const hasValidMaps = content.events.some(
      (ev) => ev.enabled && ev.maps_url.trim().startsWith("http"),
    );
    const hasGiftReady =
      !content.sections.gift ||
      content.gifts.banks.length > 0 ||
      content.gifts.personal_qris.enabled;

    return [
      { ok: hasNamesAndDate, label: "Nama mempelai & tanggal utama terisi" },
      {
        ok: hasCoverPhoto,
        label: hasCoverPhoto
          ? "Foto sampul utama siap"
          : "Foto sampul utama belum diunggah",
      },
      {
        ok: hasValidMaps,
        label: hasValidMaps
          ? "Tautan Google Maps acara valid"
          : "Tautan Google Maps belum diisi",
      },
      { ok: hasGiftReady, label: "Rekening / QRIS amplop digital siap" },
    ];
  }, [content]);

  // Penanda langkah selesai (centang di bilah langkah)
  const stepDone = useMemo(() => {
    const hasNames = Boolean(
      content.couple.bride.nick.trim() &&
      content.couple.groom.nick.trim() &&
      content.hero_date,
    );
    const hasCover = Boolean(content.cover.photo_url);
    const hasEvent = content.events.some(
      (ev) => ev.enabled && ev.maps_url.trim().startsWith("http"),
    );
    const hasGift =
      content.gifts.banks.length > 0 || content.gifts.personal_qris.enabled;
    const hasPhotos = content.gallery.photos.length > 0;
    return [
      hasNames && hasCover,
      Boolean(
        content.couple.bride.full.trim() && content.couple.groom.full.trim(),
      ),
      hasEvent,
      hasPhotos,
      hasGift,
      status === "active",
    ];
  }, [content, status]);

  // Kalkulasi pratinjau harga di Tab 8
  const estimatedCheckoutIdr = useMemo(() => {
    const isRenew = status === "active" || status === "expired";
    const base = isRenew
      ? tier === "lite"
        ? prices.RENEW_LITE_IDR
        : prices.RENEW_PRO_IDR
      : tier === "lite"
        ? prices.LITE_IDR
        : prices.PRO_IDR;
    const bump = !isRenew && selectedBumpQr ? prices.ORDER_BUMP_QR_IDR : 0;
    const discount = voucherApplied ? voucherDiscount : 0;
    const vaFee = paymentMethod === "va" ? PRICING.VA_ADMIN_FEE_IDR : 0;
    return Math.max(
      PRICING.MIN_GROSS_AMOUNT_IDR,
      base + bump - discount + vaFee,
    );
  }, [
    paymentMethod,
    prices,
    selectedBumpQr,
    status,
    tier,
    voucherApplied,
    voucherDiscount,
  ]);

  // Voucher harus dicek ulang bila paket / add-on berubah.
  useEffect(() => {
    setVoucherApplied(false);
    setVoucherDiscount(0);
  }, [tier, selectedBumpQr, status]);

  async function handleApplyVoucher() {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      showToast("Ketik kode promo dulu.");
      return;
    }
    const isRenew = status === "active" || status === "expired";
    const itemType = isRenew ? "renew_1y" : tier;

    if (mode === "local") {
      if (code === "LAUNCH20" && itemType === "pro") {
        setVoucherApplied(true);
        setVoucherDiscount(20_000);
        showToast("Kode LAUNCH20 diterapkan (-Rp20.000, simulasi lokal)");
      } else {
        setVoucherApplied(false);
        setVoucherDiscount(0);
        showToast("Mode lokal hanya mengenal LAUNCH20 untuk paket Pro.");
      }
      return;
    }

    setVoucherChecking(true);
    try {
      const res = await fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_type: itemType,
          invitation_id: invitationId,
          payment_method: paymentMethod,
          add_qr_checkin: !isRenew && selectedBumpQr,
          voucher_code: code,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        quote?: {
          discountAmount: number;
          appliedVoucherCode: string | null;
          voucherRejectionReason: string | null;
        };
        error?: { message?: string };
      };
      if (!res.ok || !json.quote) {
        setVoucherApplied(false);
        setVoucherDiscount(0);
        showToast(
          json.error?.message ?? "Kode promo belum bisa dicek. Coba lagi.",
        );
        return;
      }
      if (json.quote.appliedVoucherCode && json.quote.discountAmount > 0) {
        setVoucherApplied(true);
        setVoucherDiscount(json.quote.discountAmount);
        showToast(
          `Kode ${code} diterapkan (-${formatRupiah(json.quote.discountAmount)})`,
        );
      } else {
        setVoucherApplied(false);
        setVoucherDiscount(0);
        showToast(
          json.quote.voucherRejectionReason ?? "Kode promo tidak berlaku.",
        );
      }
    } finally {
      setVoucherChecking(false);
    }
  }

  async function handleStartCheckout() {
    setCheckoutBusy(true);
    try {
      const isRenew = status === "active" || status === "expired";
      const itemType = isRenew ? "renew_1y" : tier;

      if (mode === "local") {
        const nowIso = new Date().toISOString();
        const baseMs = expiresAt
          ? Math.max(Date.now(), new Date(expiresAt).getTime())
          : Date.now();
        const nextExpIso = new Date(baseMs + 365 * 86_400_000).toISOString();

        setStatus("active");
        setPublishedAt((prev) => prev ?? nowIso);
        setExpiresAt(nextExpIso);

        const list = loadLocalInvitations();
        saveLocalInvitations(
          list.map((rec) =>
            rec.id === invitationId
              ? {
                  ...rec,
                  tier,
                  status: "active",
                  published_at: rec.published_at ?? nowIso,
                  expires_at: nextExpIso,
                  renewal_count: isRenew
                    ? rec.renewal_count + 1
                    : rec.renewal_count,
                }
              : rec,
          ),
        );
        showToast(
          isRenew
            ? "Masa aktif diperpanjang +1 tahun (simulasi lokal)"
            : "Pembayaran terverifikasi — Generator WA & Buku Tamu terbuka!",
        );
        return;
      }

      const res = await fetch("/api/checkout/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_type: itemType,
          invitation_id: invitationId,
          payment_method: paymentMethod,
          add_qr_checkin: !isRenew && selectedBumpQr,
          voucher_code: voucherApplied
            ? voucherInput.trim().toUpperCase()
            : undefined,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        paymentUrl?: string;
        error?: { message?: string };
      };

      if (!res.ok || !json.paymentUrl) {
        showToast(json.error?.message ?? "Gagal membuat sesi pembayaran.");
        return;
      }

      trackPixel("InitiateCheckout", {
        value: estimatedCheckoutIdr,
        currency: "IDR",
        content_name: itemType,
      });

      window.location.href = json.paymentUrl;
    } finally {
      setCheckoutBusy(false);
    }
  }

  async function handleActivateViaWoQuota() {
    if (status === "active") return;
    setCheckoutBusy(true);
    try {
      if (mode === "local") {
        const nowIso = new Date().toISOString();
        const nextExpIso = new Date(
          Date.now() + 365 * 86_400_000,
        ).toISOString();
        setTier("pro");
        setStatus("active");
        setPublishedAt(nowIso);
        setExpiresAt(nextExpIso);

        const list = loadLocalInvitations();
        saveLocalInvitations(
          list.map((rec) =>
            rec.id === invitationId
              ? {
                  ...rec,
                  tier: "pro",
                  is_whitelabel: true,
                  status: "active",
                  published_at: nowIso,
                  expires_at: nextExpIso,
                }
              : rec,
          ),
        );
        showToast("1 Kuota WO dipotong — Undangan klien aktif 1 tahun!");
        return;
      }

      const res = await fetch(
        `/api/invitations/${encodeURIComponent(invitationId)}/activate-quota`,
        { method: "POST" },
      );

      const json = (await res.json().catch(() => ({}))) as {
        activation?: { expires_at?: string };
        error?: { message?: string };
      };

      if (!res.ok) {
        showToast(json.error?.message ?? "Gagal mengaktifkan kuota WO.");
        return;
      }

      setTier("pro");
      setStatus("active");
      setPublishedAt(new Date().toISOString());
      setExpiresAt(json.activation?.expires_at ?? null);
      showToast("1 Kuota WO dipotong — Undangan klien aktif 1 tahun!");
    } finally {
      setCheckoutBusy(false);
    }
  }

  // Tambah tamu massal di Tab 8 (hanya saat status === 'active')
  async function handleAddBulkGuests() {
    if (status !== "active") return;
    const parsedNames = parseBulkGuestNames(bulkGuestRaw);
    if (parsedNames.length === 0) {
      showToast("Masukkan minimal satu nama tamu.");
      return;
    }

    if (mode === "cloud") {
      const res = await fetch(
        `/api/invitations/${encodeURIComponent(invitationId)}/guests`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ raw_names: bulkGuestRaw }),
        },
      );
      const json = (await res.json().catch(() => ({}))) as {
        guests?: StudioGuestItem[];
        error?: { message?: string };
      };
      if (!res.ok || !json.guests) {
        showToast(json.error?.message ?? "Gagal menyimpan daftar tamu.");
        return;
      }
      setGuests((prev) => [...json.guests!, ...prev]);
      setBulkGuestRaw("");
      showToast(`${json.guests.length} nama tamu ditambahkan ke daftar WA`);
      return;
    }

    const added: StudioGuestItem[] = parsedNames.map((name, idx) => ({
      id: `g-${Date.now()}-${idx}`,
      name,
      is_sent: false,
    }));

    const nextGuests = [...added, ...guests];
    setGuests(nextGuests);
    persistLocalGuestsAndRsvps(nextGuests, rsvps);
    setBulkGuestRaw("");
    showToast(`${added.length} nama tamu ditambahkan ke daftar WA`);
  }

  function handleCopyOrSendWa(guest: StudioGuestItem, openWaWindow: boolean) {
    if (status !== "active") return;
    const message = buildWhatsAppBroadcastMessage({
      templateBody: content.wa_template.body,
      guestName: guest.name,
      coupleTitle,
      heroDateIso: content.hero_date,
      baseUrl: "https://vowli.art",
      slug,
      qrToken: guest.qr_token ?? null,
    });

    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(message);
    }

    const nextGuests = guests.map((g) =>
      g.id === guest.id ? { ...g, is_sent: true } : g,
    );
    setGuests(nextGuests);
    persistLocalGuestsAndRsvps(nextGuests, rsvps);

    if (mode === "cloud") {
      void fetch(
        `/api/invitations/${encodeURIComponent(invitationId)}/guests`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guest_id: guest.id, is_sent: true }),
        },
      );
    }

    if (openWaWindow) {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } else {
      showToast(`Pesan WA untuk ${guest.name} disalin`);
    }
  }

  // Moderasi RSVP & Export CSV Jumlah_Pax di Tab 9
  function handleToggleHideRsvp(rsvpId: string) {
    if (status !== "active") return;
    const target = rsvps.find((r) => r.id === rsvpId);
    if (!target) return;
    const nextHidden = !target.is_hidden;
    const next = rsvps.map((r) =>
      r.id === rsvpId ? { ...r, is_hidden: nextHidden } : r,
    );
    setRsvps(next);
    persistLocalGuestsAndRsvps(guests, next);

    if (mode === "cloud") {
      void fetch(`/api/invitations/${encodeURIComponent(invitationId)}/rsvps`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rsvp_id: rsvpId, is_hidden: nextHidden }),
      });
    }
  }

  function handleDeleteRsvp(rsvpId: string) {
    if (status !== "active") return;
    const next = rsvps.filter((r) => r.id !== rsvpId);
    setRsvps(next);
    persistLocalGuestsAndRsvps(guests, next);

    if (mode === "cloud") {
      void fetch(`/api/invitations/${encodeURIComponent(invitationId)}/rsvps`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rsvp_id: rsvpId }),
      });
    }
    showToast("Ucapan dihapus");
  }

  function handleExportRsvpCsv() {
    if (status !== "active") return;
    if (mode === "cloud") {
      window.location.href = `/api/invitations/${encodeURIComponent(invitationId)}/rsvps/export`;
      return;
    }
    const header = ["Nama", "Status", "Jumlah_Pax", "Ucapan", "Tersembunyi"];
    const rows = rsvps.map((r) => [
      r.guest_name,
      r.attendance,
      String(r.pax || 1),
      r.message,
      r.is_hidden ? "Ya" : "Tidak",
    ]);

    const csvText = [header, ...rows]
      .map((cols) =>
        cols.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rsvp-${slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`File rsvp-${slug}.csv berhasil diunduh`);
  }

  const visibleRsvpsForPreview = useMemo(
    () =>
      rsvps
        .filter((r) => !r.is_hidden)
        .map((r) => ({
          id: r.id,
          guest_name: r.guest_name,
          attendance: r.attendance,
          pax: r.pax,
          message: r.message,
          created_at: r.created_at,
        })),
    [rsvps],
  );

  const footerBrandProp = useMemo(() => {
    if (initialIsWhitelabel) {
      return {
        kind: "whitelabel" as const,
        brand: {
          brand_name: initialWoBrandName || "Wedding Organizer",
          logo_url: null,
          wa_number: initialWoContact || null,
        },
      };
    }
    if (tier === "lite") {
      return { kind: "lite_vowli" as const };
    }
    return { kind: "none" as const };
  }, [initialIsWhitelabel, initialWoBrandName, initialWoContact, tier]);

  const totalPaxHadir = useMemo(
    () =>
      rsvps
        .filter((r) => r.attendance === "Hadir")
        .reduce((acc, r) => acc + (r.pax || 1), 0),
    [rsvps],
  );

  const galleryFull =
    content.gallery.photos.length >= MEDIA_LIMITS.MAX_GALLERY_PHOTOS;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/dashboard"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
            >
              ← Dashboard
            </Link>
            <div className="truncate">
              <div className="text-sm font-bold tracking-tight text-slate-900 truncate">
                {coupleTitle}
              </div>
              <div className="text-[11px] text-slate-500 hidden sm:block truncate">
                vowli.art/{slug} · {selectedTheme.name}
              </div>
            </div>
          </div>

          <nav
            aria-label="Mode Studio"
            className="hidden sm:flex items-center bg-slate-100 p-1 rounded-xl gap-1"
          >
            {(
              [
                { id: "builder", label: "Isi Undangan" },
                { id: "full", label: "Preview Penuh" },
                { id: "json", label: "JSON Schema" },
              ] as const
            )
              .filter(
                (v) => v.id !== "json" || process.env.NODE_ENV !== "production",
              )
              .map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setStudioView(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                    studioView === v.id
                      ? "font-semibold bg-white text-slate-900 shadow-xs"
                      : "font-medium text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {v.label}
                </button>
              ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <span className="text-[11px] font-medium text-slate-500">
              {saveStatus === "saving"
                ? "Menyimpan..."
                : saveStatus === "offline_backup"
                  ? "Cadangan lokal aktif"
                  : saveStatus === "error"
                    ? "Gagal simpan"
                    : "Tersimpan otomatis"}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                status === "active"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  status === "active" ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {status === "active"
                ? `Aktif (${tier.toUpperCase()})`
                : "Draft (Preview)"}
            </span>
          </div>
        </div>
      </header>

      {/* Banner Pemulihan Cadangan Lokal atau Error Auto-Save */}
      {(recoveryBackup || autosaveError) && (
        <div className="max-w-[1380px] w-full mx-auto px-4 pt-4 space-y-2">
          {recoveryBackup && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
              <span>
                Ditemukan cadangan lokal di perangkat ini yang lebih baru
                daripada versi server.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isSlugLocked) setSlug(recoveryBackup.slug);
                    setContent(recoveryBackup.content_json);
                    setRecoveryBackup(null);
                    showToast("Cadangan lokal berhasil dipulihkan");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Pulihkan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearDraftBackup(invitationId);
                    setRecoveryBackup(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-amber-300 font-semibold cursor-pointer"
                >
                  Abaikan
                </button>
              </div>
            </div>
          )}

          {autosaveError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {autosaveError}
            </div>
          )}
        </div>
      )}

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 py-5 pb-28 lg:pb-24">
        {studioView === "builder" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Kolom Kiri (7 Kolom): 9-Tab Studio Builder */}
            <div className="lg:col-span-7 space-y-4">
              {/* Bilah langkah: lingkaran bernomor, satu per langkah */}
              <div className="bg-white rounded-2xl border border-slate-200 px-3 pt-3 pb-2.5 shadow-xs">
                <ol
                  className="flex items-start justify-between gap-1"
                  aria-label="Langkah pengisian"
                >
                  {BUILDER_STEPS.map((st) => {
                    const active = step === st.num;
                    const done = stepDone[st.num - 1] && !active;
                    return (
                      <li key={st.num} className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => goToStep(st.num)}
                          aria-current={active ? "step" : undefined}
                          className="w-full flex flex-col items-center gap-1 cursor-pointer"
                        >
                          <span
                            className={`w-8 h-8 rounded-full grid place-items-center text-xs font-bold transition ${
                              active
                                ? "bg-slate-900 text-white ring-4 ring-slate-900/10"
                                : done
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {done ? "✓" : st.num}
                          </span>
                          <span
                            className={`text-[10px] leading-tight truncate max-w-full ${
                              active
                                ? "font-bold text-slate-900"
                                : "font-medium text-slate-500"
                            }`}
                          >
                            {st.short}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="px-1">
                <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  Langkah {step} dari {BUILDER_STEPS.length}
                </div>
                <h1 className="text-lg font-bold text-slate-900 leading-tight">
                  {currentStep.title}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {currentStep.hint}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
                <div className="space-y-7 [&>*+*]:border-t [&>*+*]:border-slate-100 [&>*+*]:pt-7">
                  {/* ==================== TAB 1: SAMPUL & SEKSI ==================== */}
                  {showTab(1) && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Panggilan Wanita
                          </label>
                          <input
                            type="text"
                            value={content.couple.bride.nick}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    nick: e.target.value,
                                  },
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Panggilan Pria
                          </label>
                          <input
                            type="text"
                            value={content.couple.groom.nick}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    nick: e.target.value,
                                  },
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Tanggal Utama (Hero &amp; Countdown)
                          </label>
                          <input
                            type="date"
                            value={content.hero_date}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                hero_date: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-slate-700">
                              Slug URL
                            </label>
                            {isSlugLocked && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                Terkunci (Aktif)
                              </span>
                            )}
                          </div>
                          <div className="flex rounded-xl border border-slate-200 overflow-hidden">
                            <span className="bg-slate-50 px-2.5 py-2 text-xs text-slate-500 border-r border-slate-200">
                              vowli.art/
                            </span>
                            <input
                              type="text"
                              disabled={isSlugLocked}
                              value={slug}
                              onChange={(e) =>
                                setSlug(sanitizeSlug(e.target.value))
                              }
                              className={`w-full px-2.5 py-2 text-sm focus:outline-none ${
                                isSlugLocked
                                  ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                                  : "bg-white"
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Simulasi Nama Tamu (`?to=`)
                          </label>
                          <input
                            type="text"
                            value={guestToPreview}
                            onChange={(e) => setGuestToPreview(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Pilih Tema Undangan
                          </label>
                          <select
                            value={content.theme_id}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                theme_id: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          >
                            {THEME_LIST.map((th) => (
                              <option key={th.id} value={th.id}>
                                {th.name} ({th.minTier.toUpperCase()}
                                {th.supports3d ? " · 3D" : ""})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Judul Atas Sampul
                          </label>
                          <input
                            type="text"
                            value={content.cover.label_top}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                cover: {
                                  ...prev.cover,
                                  label_top: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Teks Tombol Buka Undangan
                          </label>
                          <input
                            type="text"
                            value={content.cover.button_text}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                cover: {
                                  ...prev.cover,
                                  button_text: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-slate-700">
                              Foto Sampul Utama (Atas)
                            </label>
                            {content.cover.photo_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    cover: { ...prev.cover, photo_url: null },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === "cover"}
                            onChange={(e) =>
                              void handleSingleImageUpload(
                                e.target.files?.[0],
                                "cover",
                                (url) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    cover: { ...prev.cover, photo_url: url },
                                  })),
                                "sampul utama",
                              )
                            }
                            className="block w-full text-xs text-slate-500 file:mr-2.5 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-slate-700">
                              Foto Sampul Penutup (Bawah)
                            </label>
                            {content.closing.photo_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    closing: {
                                      ...prev.closing,
                                      photo_url: null,
                                    },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === "closing"}
                            onChange={(e) =>
                              void handleSingleImageUpload(
                                e.target.files?.[0],
                                "closing",
                                (url) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    closing: {
                                      ...prev.closing,
                                      photo_url: url,
                                    },
                                  })),
                                "penutup",
                              )
                            }
                            className="block w-full text-xs text-slate-500 file:mr-2.5 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Teks Ucapan Penutup
                          </label>
                          <input
                            type="text"
                            value={content.closing.text}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                closing: {
                                  ...prev.closing,
                                  text: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-slate-900"
                          />
                        </div>
                      </div>

                      {/* BGM: cukup link YouTube */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            Musik Latar (BGM)
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={content.bgm.enabled}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  bgm: {
                                    ...prev.bgm,
                                    enabled: e.target.checked,
                                    source: "youtube",
                                  },
                                }))
                              }
                              className="rounded"
                            />
                            <span>Aktifkan BGM</span>
                          </label>
                        </div>

                        {content.bgm.enabled && (
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <input
                              type="url"
                              value={content.bgm.youtube_url ?? ""}
                              onChange={(e) => {
                                const rawUrl = e.target.value;
                                const ytId = extractYoutubeId(rawUrl);
                                setContent((prev) => ({
                                  ...prev,
                                  bgm: {
                                    ...prev.bgm,
                                    source: "youtube",
                                    youtube_url: rawUrl || null,
                                    youtube_id: ytId,
                                  },
                                }));
                              }}
                              placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                              className="sm:col-span-9 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-slate-900"
                            />
                            <input
                              type="number"
                              min={0}
                              value={content.bgm.start_seconds}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  bgm: {
                                    ...prev.bgm,
                                    start_seconds: Math.max(
                                      0,
                                      Number(e.target.value) || 0,
                                    ),
                                  },
                                }))
                              }
                              placeholder="Mulai (dtk)"
                              title="Mulai putar dari detik ke-"
                              className="sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-slate-900"
                            />
                            <div
                              className={`sm:col-span-12 text-[11px] ${
                                !content.bgm.youtube_url
                                  ? "text-slate-500"
                                  : content.bgm.youtube_id
                                    ? "font-semibold text-emerald-700"
                                    : "text-rose-600"
                              }`}
                            >
                              {!content.bgm.youtube_url
                                ? "Tempel link YouTube lagu pilihan Anda. Lagu diputar otomatis saat tamu menekan Buka Undangan. Isi kolom detik bila ingin mulai dari bagian tertentu."
                                : content.bgm.youtube_id
                                  ? `Tautan valid · Video ID: ${content.bgm.youtube_id}`
                                  : "Format tautan YouTube belum dikenali."}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Toggle Motion 2.5D / 3D */}
                      <details className="group rounded-xl border border-slate-200 bg-slate-50/60">
                        <summary className="cursor-pointer select-none list-none px-3.5 py-3 flex items-center justify-between text-xs font-bold text-slate-800">
                          <span>
                            Pengaturan lanjutan (efek gerak &amp; bagian
                            undangan)
                          </span>
                          <span className="text-slate-400 group-open:rotate-180 transition">
                            ▾
                          </span>
                        </summary>
                        <div className="px-3.5 pb-3.5 space-y-3">
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                Efek Gerak 3D
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Mengaktifkan gerbang 3D sampul, parallax botani,
                                dan kartu rekening tilt.
                              </div>
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer shrink-0">
                              <input
                                type="checkbox"
                                checked={content.motion_enabled}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    motion_enabled: e.target.checked,
                                  }))
                                }
                                className="rounded w-4 h-4"
                              />
                              <span>Aktif</span>
                            </label>
                          </div>

                          {/* Pengatur Visibilitas 8 Seksi */}
                          <div className="pt-3 border-t border-slate-100">
                            <div className="text-xs font-semibold text-slate-700 mb-2">
                              Bagian yang ditampilkan di undangan
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {(
                                Object.keys(SECTION_LABELS) as Array<
                                  keyof InvitationSections
                                >
                              ).map((secKey) => {
                                const checked = content.sections[secKey];
                                return (
                                  <label
                                    key={secKey}
                                    className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                                      checked
                                        ? "border-slate-900 bg-slate-50"
                                        : "border-slate-200 bg-white"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) =>
                                        setContent((prev) => ({
                                          ...prev,
                                          sections: {
                                            ...prev.sections,
                                            [secKey]: e.target.checked,
                                          },
                                        }))
                                      }
                                      className="rounded"
                                    />
                                    <span className="font-medium text-slate-700 truncate">
                                      {SECTION_LABELS[secKey]}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </details>
                    </div>
                  )}

                  {/* ==================== TAB 2: AYAT / KUTIPAN ==================== */}
                  {showTab(2) && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          Kutipan &amp; Ayat Suci
                        </h2>
                        <p className="text-xs text-slate-500">
                          Pilih kategori lalu klik kartu kutipan siap pakai—teks
                          tetap dapat disunting manual.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(
                          Object.keys(RELIGION_LABELS) as ReligionCategory[]
                        ).map((rel) => {
                          const active = content.quote.religion === rel;
                          return (
                            <button
                              key={rel}
                              type="button"
                              onClick={() =>
                                setContent((prev) => ({
                                  ...prev,
                                  quote: { ...prev.quote, religion: rel },
                                }))
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                                active
                                  ? "font-semibold bg-slate-900 text-white"
                                  : "font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                            >
                              {RELIGION_LABELS[rel]}
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto pr-1">
                        {QUOTE_BANK[content.quote.religion].map(
                          (verse, idx) => (
                            <button
                              key={`${verse.ref}-${idx}`}
                              type="button"
                              onClick={() =>
                                setContent((prev) => ({
                                  ...prev,
                                  quote: {
                                    ...prev.quote,
                                    text: verse.text,
                                    ref: verse.ref,
                                  },
                                }))
                              }
                              className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                                content.quote.ref === verse.ref
                                  ? "border-slate-900 bg-slate-50"
                                  : "border-slate-200 bg-white hover:border-slate-400"
                              }`}
                            >
                              <div className="text-[11px] font-bold text-slate-900">
                                {verse.ref}
                              </div>
                              <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                                {verse.text}
                              </div>
                            </button>
                          ),
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Teks Kutipan / Ayat
                        </label>
                        <textarea
                          rows={3}
                          value={content.quote.text}
                          onChange={(e) =>
                            setContent((prev) => ({
                              ...prev,
                              quote: { ...prev.quote, text: e.target.value },
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Sumber / Nama Surat
                          </label>
                          <input
                            type="text"
                            value={content.quote.ref}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                quote: { ...prev.quote, ref: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-slate-700">
                              Foto Header Ayat
                            </label>
                            {content.quote.photo_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    quote: { ...prev.quote, photo_url: null },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === "quote"}
                            onChange={(e) =>
                              void handleSingleImageUpload(
                                e.target.files?.[0],
                                "quote",
                                (url) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    quote: { ...prev.quote, photo_url: url },
                                  })),
                                "header ayat",
                              )
                            }
                            className="block w-full text-xs text-slate-500 file:mr-2.5 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 3: MEMPELAI ==================== */}
                  {showTab(3) && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            Profil Kedua Mempelai
                          </h2>
                          <p className="text-xs text-slate-500">
                            Urutan nama otomatis tersinkron ke sampul, hero,
                            pesan WA, dan penutup.
                          </p>
                        </div>
                        <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
                          {(
                            [
                              { id: "bride_first", label: "Wanita & Pria" },
                              { id: "groom_first", label: "Pria & Wanita" },
                            ] as ReadonlyArray<{
                              id: CoupleOrder;
                              label: string;
                            }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setContent((prev) => ({
                                  ...prev,
                                  couple_order: opt.id,
                                }))
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] transition cursor-pointer ${
                                content.couple_order === opt.id
                                  ? "font-semibold bg-white text-slate-900 shadow-xs"
                                  : "font-medium text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {isCoupleFullNameLocked && (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                          Nama lengkap mempelai terkunci setelah 7 hari
                          publikasi untuk menjaga keaslian undangan. Untuk
                          pasangan lain, gunakan tombol{" "}
                          <strong>+ Buat Undangan Baru</strong> di Dashboard.
                        </div>
                      )}

                      {/* Kartu Wanita */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="text-xs font-bold text-slate-800">
                          Mempelai Wanita
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            disabled={isCoupleFullNameLocked}
                            value={content.couple.bride.full}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    full: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Nama lengkap mempelai wanita"
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs disabled:bg-slate-100"
                          />
                          <input
                            type="text"
                            value={content.couple.bride.ig}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    ig: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="@instagram"
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            value={content.couple.bride.parents}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    parents: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Putri dari Bapak ... & Ibu ..."
                            className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          />
                          <div className="sm:col-span-2 flex items-center gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingSlot === "bride"}
                              onChange={(e) =>
                                void handleSingleImageUpload(
                                  e.target.files?.[0],
                                  "bride",
                                  (url) =>
                                    setContent((prev) => ({
                                      ...prev,
                                      couple: {
                                        ...prev.couple,
                                        bride: {
                                          ...prev.couple.bride,
                                          photo_url: url,
                                        },
                                      },
                                    })),
                                  "mempelai wanita",
                                )
                              }
                              className="flex-1 text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-white file:text-slate-700"
                            />
                            {content.couple.bride.photo_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    couple: {
                                      ...prev.couple,
                                      bride: {
                                        ...prev.couple.bride,
                                        photo_url: null,
                                      },
                                    },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Kartu Pria */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="text-xs font-bold text-slate-800">
                          Mempelai Pria
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            disabled={isCoupleFullNameLocked}
                            value={content.couple.groom.full}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    full: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Nama lengkap mempelai pria"
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs disabled:bg-slate-100"
                          />
                          <input
                            type="text"
                            value={content.couple.groom.ig}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    ig: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="@instagram"
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            value={content.couple.groom.parents}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    parents: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Putra dari Bapak ... & Ibu ..."
                            className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          />
                          <div className="sm:col-span-2 flex items-center gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingSlot === "groom"}
                              onChange={(e) =>
                                void handleSingleImageUpload(
                                  e.target.files?.[0],
                                  "groom",
                                  (url) =>
                                    setContent((prev) => ({
                                      ...prev,
                                      couple: {
                                        ...prev.couple,
                                        groom: {
                                          ...prev.couple.groom,
                                          photo_url: url,
                                        },
                                      },
                                    })),
                                  "mempelai pria",
                                )
                              }
                              className="flex-1 text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-white file:text-slate-700"
                            />
                            {content.couple.groom.photo_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    couple: {
                                      ...prev.couple,
                                      groom: {
                                        ...prev.couple.groom,
                                        photo_url: null,
                                      },
                                    },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Turut Mengundang */}
                      <TurutMengundangEditor
                        value={content.turut_mengundang}
                        brideNick={content.couple.bride.nick}
                        groomNick={content.couple.groom.nick}
                        groomFirst={content.couple_order === "groom_first"}
                        onChange={(next) =>
                          setContent((prev) => ({
                            ...prev,
                            turut_mengundang: next,
                          }))
                        }
                      />
                    </div>
                  )}

                  {/* ==================== TAB 4: ACARA & LIVE ==================== */}
                  {showTab(4) && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            Rangkaian Acara &amp; Siaran Langsung
                          </h2>
                          <p className="text-xs text-slate-500">
                            Atur 3 kartu acara (Akad, Resepsi, Ngunduh Mantu)
                            beserta tautan Google Maps.
                          </p>
                        </div>
                        <select
                          value={content.timezone}
                          onChange={(e) =>
                            setContent((prev) => ({
                              ...prev,
                              timezone: e.target.value as TimezoneCode,
                            }))
                          }
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          {(
                            Object.keys(TIMEZONE_OFFSETS) as TimezoneCode[]
                          ).map((tz) => (
                            <option key={tz} value={tz}>
                              {TIMEZONE_OFFSETS[tz].label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-3">
                        {content.events.map((ev, idx) => (
                          <div
                            key={ev.id}
                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <input
                                type="text"
                                value={ev.title}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    events: prev.events.map((item, i) =>
                                      i === idx
                                        ? { ...item, title: e.target.value }
                                        : item,
                                    ),
                                  }))
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-900"
                              />
                              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={ev.enabled}
                                  onChange={(e) =>
                                    setContent((prev) => ({
                                      ...prev,
                                      events: prev.events.map((item, i) =>
                                        i === idx
                                          ? {
                                              ...item,
                                              enabled: e.target.checked,
                                            }
                                          : item,
                                      ),
                                    }))
                                  }
                                  className="rounded"
                                />
                                <span>Aktif</span>
                              </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="date"
                                value={ev.date}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    events: prev.events.map((item, i) =>
                                      i === idx
                                        ? { ...item, date: e.target.value }
                                        : item,
                                    ),
                                  }))
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                value={ev.time}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    events: prev.events.map((item, i) =>
                                      i === idx
                                        ? { ...item, time: e.target.value }
                                        : item,
                                    ),
                                  }))
                                }
                                placeholder="09:00 - Selesai"
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                value={ev.venue}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    events: prev.events.map((item, i) =>
                                      i === idx
                                        ? { ...item, venue: e.target.value }
                                        : item,
                                    ),
                                  }))
                                }
                                placeholder="Nama gedung / kediaman"
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                value={ev.address}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    events: prev.events.map((item, i) =>
                                      i === idx
                                        ? { ...item, address: e.target.value }
                                        : item,
                                    ),
                                  }))
                                }
                                placeholder="Alamat lengkap"
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="url"
                                value={ev.maps_url}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    events: prev.events.map((item, i) =>
                                      i === idx
                                        ? { ...item, maps_url: e.target.value }
                                        : item,
                                    ),
                                  }))
                                }
                                placeholder="https://maps.google.com/..."
                                className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">
                            Seksi Live Streaming YouTube
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={content.live_streaming.enabled}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  live_streaming: {
                                    ...prev.live_streaming,
                                    enabled: e.target.checked,
                                  },
                                }))
                              }
                              className="rounded"
                            />
                            <span>Aktifkan</span>
                          </label>
                        </div>
                        <input
                          type="url"
                          value={content.live_streaming.url}
                          onChange={(e) =>
                            setContent((prev) => ({
                              ...prev,
                              live_streaming: {
                                ...prev.live_streaming,
                                url: e.target.value,
                              },
                            }))
                          }
                          placeholder="https://youtube.com/live/..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 5: LOVE STORY ==================== */}
                  {showTab(5) && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            Kisah Cinta (opsional)
                          </h2>
                          <p className="text-xs text-slate-500">
                            Unggah foto sampul cerita dan susun bab secara
                            kronologis.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setContent((prev) => ({
                              ...prev,
                              love_story: {
                                ...prev.love_story,
                                chapters: [
                                  ...prev.love_story.chapters,
                                  {
                                    title: `BAB ${prev.love_story.chapters.length + 1}`,
                                    body: "Tuliskan momen berkesan Anda bersama pasangan.",
                                  },
                                ].slice(0, 12),
                              },
                            }))
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                        >
                          + Bab Baru
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-slate-700">
                              Foto Love Story
                            </label>
                            {content.love_story.photo_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    love_story: {
                                      ...prev.love_story,
                                      photo_url: null,
                                    },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === "love_story"}
                            onChange={(e) =>
                              void handleSingleImageUpload(
                                e.target.files?.[0],
                                "love_story",
                                (url) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    love_story: {
                                      ...prev.love_story,
                                      photo_url: url,
                                    },
                                  })),
                                "cerita cinta",
                              )
                            }
                            className="block w-full text-xs text-slate-500 file:mr-2.5 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700"
                          />
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-slate-700 mb-1">
                            Rasio Foto Love Story
                          </div>
                          <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1 w-full">
                            {(
                              [
                                { id: "landscape", label: "Landscape (16:9)" },
                                { id: "portrait", label: "Portrait (3:4)" },
                              ] as ReadonlyArray<{
                                id: LoveStoryAspect;
                                label: string;
                              }>
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    love_story: {
                                      ...prev.love_story,
                                      photo_aspect: opt.id,
                                    },
                                  }))
                                }
                                className={`flex-1 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                                  content.love_story.photo_aspect === opt.id
                                    ? "font-semibold bg-white text-slate-900 shadow-xs"
                                    : "font-medium text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                        {content.love_story.chapters.map((chapter, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <input
                                type="text"
                                value={chapter.title}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    love_story: {
                                      ...prev.love_story,
                                      chapters: prev.love_story.chapters.map(
                                        (c, i) =>
                                          i === idx
                                            ? { ...c, title: e.target.value }
                                            : c,
                                      ),
                                    },
                                  }))
                                }
                                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold uppercase"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    love_story: {
                                      ...prev.love_story,
                                      chapters: prev.love_story.chapters.filter(
                                        (_, i) => i !== idx,
                                      ),
                                    },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 px-2 cursor-pointer"
                              >
                                Hapus
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={chapter.body}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  love_story: {
                                    ...prev.love_story,
                                    chapters: prev.love_story.chapters.map(
                                      (c, i) =>
                                        i === idx
                                          ? { ...c, body: e.target.value }
                                          : c,
                                    ),
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 6: GALERI & FILM ==================== */}
                  {showTab(6) && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-sm font-bold text-slate-900">
                              Galeri Foto &amp; Video Prewedding
                            </h2>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                                galleryFull
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {content.gallery.photos.length} /{" "}
                              {MEDIA_LIMITS.MAX_GALLERY_PHOTOS} Foto
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Maksimal {MEDIA_LIMITS.MAX_GALLERY_PHOTOS} file foto
                            (otomatis dikompresi ke WebP &lt; 300 KB di
                            browser).
                          </p>
                        </div>

                        <label
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                            galleryFull || uploadingSlot === "gallery"
                              ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                              : "bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                          }`}
                        >
                          {uploadingSlot === "gallery"
                            ? "Mengompresi..."
                            : "+ Upload Foto"}
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={
                              galleryFull || uploadingSlot === "gallery"
                            }
                            onChange={(e) =>
                              void handleGalleryFilesSelected(
                                e.target.files,
                                e.currentTarget,
                              )
                            }
                            className="hidden"
                          />
                        </label>
                      </div>

                      {content.gallery.photos.length === 0 ? (
                        <div className="p-6 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                          Belum ada foto galeri diunggah (batas keras{" "}
                          {MEDIA_LIMITS.MAX_GALLERY_PHOTOS} foto). Tekan{" "}
                          <strong>+ Upload Foto</strong> untuk memilih beberapa
                          foto sekaligus.
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                          {content.gallery.photos.map((photoUrl, idx) => (
                            <div
                              key={`${photoUrl}-${idx}`}
                              className="relative rounded-xl overflow-hidden border border-slate-200 h-24"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photoUrl}
                                alt={`Galeri ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                aria-label={`Hapus foto galeri ${idx + 1}`}
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    gallery: {
                                      ...prev.gallery,
                                      photos: prev.gallery.photos.filter(
                                        (_, i) => i !== idx,
                                      ),
                                    },
                                  }))
                                }
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 text-white text-[10px] font-bold cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-7">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Tautan Video Prewedding YouTube (Opsional)
                          </label>
                          <input
                            type="url"
                            value={content.gallery.youtube_url ?? ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setContent((prev) => ({
                                ...prev,
                                gallery: {
                                  ...prev.gallery,
                                  youtube_url: val || null,
                                  video_aspect: detectVideoAspectFromUrl(
                                    val,
                                    prev.gallery.video_aspect,
                                  ),
                                },
                              }));
                            }}
                            placeholder="https://youtube.com/watch?v=... atau /shorts/..."
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <div className="text-xs font-semibold text-slate-700 mb-1">
                            Format Tampilan Video
                          </div>
                          <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1 w-full">
                            {(
                              [
                                { id: "16:9", label: "16:9 Cinema" },
                                { id: "9:16", label: "9:16 Shorts" },
                              ] as ReadonlyArray<{
                                id: VideoAspect;
                                label: string;
                              }>
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    gallery: {
                                      ...prev.gallery,
                                      video_aspect: opt.id,
                                    },
                                  }))
                                }
                                className={`flex-1 py-1.5 rounded-lg text-[11px] transition cursor-pointer ${
                                  content.gallery.video_aspect === opt.id
                                    ? "font-semibold bg-white text-slate-900 shadow-xs"
                                    : "font-medium text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 7: GIFT & KADO ==================== */}
                  {showTab(7) && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            Amplop Digital &amp; Alamat Kado
                          </h2>
                          <p className="text-xs text-slate-500">
                            Rekening bank / e-wallet (kartu 3D tilt) dan alamat
                            kado fisik.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setContent((prev) => ({
                              ...prev,
                              gifts: {
                                ...prev.gifts,
                                banks: [
                                  ...prev.gifts.banks,
                                  {
                                    bank: "MANDIRI",
                                    holder: prev.couple.bride.full,
                                    number: "0000000000",
                                  },
                                ].slice(0, 6),
                              },
                            }))
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                        >
                          + Rekening
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {content.gifts.banks.map((bankItem, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                          >
                            <input
                              type="text"
                              value={bankItem.bank}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  gifts: {
                                    ...prev.gifts,
                                    banks: prev.gifts.banks.map((b, i) =>
                                      i === idx
                                        ? { ...b, bank: e.target.value }
                                        : b,
                                    ),
                                  },
                                }))
                              }
                              placeholder="BCA / Mandiri"
                              className="sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                            />
                            <input
                              type="text"
                              value={bankItem.holder}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  gifts: {
                                    ...prev.gifts,
                                    banks: prev.gifts.banks.map((b, i) =>
                                      i === idx
                                        ? { ...b, holder: e.target.value }
                                        : b,
                                    ),
                                  },
                                }))
                              }
                              placeholder="Nama pemilik rekening"
                              className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              value={bankItem.number}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  gifts: {
                                    ...prev.gifts,
                                    banks: prev.gifts.banks.map((b, i) =>
                                      i === idx
                                        ? { ...b, number: e.target.value }
                                        : b,
                                    ),
                                  },
                                }))
                              }
                              placeholder="Nomor rekening"
                              className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono-tabular"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setContent((prev) => ({
                                  ...prev,
                                  gifts: {
                                    ...prev.gifts,
                                    banks: prev.gifts.banks.filter(
                                      (_, i) => i !== idx,
                                    ),
                                  },
                                }))
                              }
                              className="sm:col-span-1 text-xs font-semibold text-rose-600 cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Kado Fisik */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">
                            Kartu Kirim Kado Fisik (KADO)
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={content.gifts.physical_kado.enabled}
                              onChange={(e) =>
                                setContent((prev) => ({
                                  ...prev,
                                  gifts: {
                                    ...prev.gifts,
                                    physical_kado: {
                                      ...prev.gifts.physical_kado,
                                      enabled: e.target.checked,
                                    },
                                  },
                                }))
                              }
                              className="rounded"
                            />
                            <span>Tampilkan</span>
                          </label>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={content.gifts.physical_kado.name}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                gifts: {
                                  ...prev.gifts,
                                  physical_kado: {
                                    ...prev.gifts.physical_kado,
                                    name: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Nama penerima kado"
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            value={content.gifts.physical_kado.address}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                gifts: {
                                  ...prev.gifts,
                                  physical_kado: {
                                    ...prev.gifts.physical_kado,
                                    address: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Alamat pengiriman kado"
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>

                      {/* QRIS Pribadi */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">
                            Gambar QRIS Pribadi (Opsional)
                          </span>
                          <div className="flex items-center gap-3">
                            {content.gifts.personal_qris.image_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    gifts: {
                                      ...prev.gifts,
                                      personal_qris: {
                                        enabled: false,
                                        image_url: null,
                                      },
                                    },
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={content.gifts.personal_qris.enabled}
                                onChange={(e) =>
                                  setContent((prev) => ({
                                    ...prev,
                                    gifts: {
                                      ...prev.gifts,
                                      personal_qris: {
                                        ...prev.gifts.personal_qris,
                                        enabled: e.target.checked,
                                      },
                                    },
                                  }))
                                }
                                className="rounded"
                              />
                              <span>Tampilkan</span>
                            </label>
                          </div>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingSlot === "qris"}
                          onChange={(e) =>
                            void handleSingleImageUpload(
                              e.target.files?.[0],
                              "qris",
                              (url) =>
                                setContent((prev) => ({
                                  ...prev,
                                  gifts: {
                                    ...prev.gifts,
                                    personal_qris: {
                                      enabled: true,
                                      image_url: url,
                                    },
                                  },
                                })),
                              "QRIS pribadi",
                            )
                          }
                          className="block w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-white file:text-slate-700"
                        />
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 8: WA & PUBLIKASI ==================== */}
                  {showTab(8) && (
                    <div className="space-y-5">
                      {status !== "active" ? (
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                          <div className="text-xs font-bold text-amber-900">
                            Generator Sebar WA &amp; Buku Tamu Terkunci (Status
                            Draf)
                          </div>
                          <p className="text-[11px] text-amber-800 leading-relaxed">
                            Generator Pesan WhatsApp massal 4 preset dan
                            penerimaan RSVP terkunci di server selama undangan
                            berstatus <strong>Draft</strong>. Aktifkan paket 1
                            tahun untuk membuka seluruh fitur sebar otomatis.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h2 className="text-sm font-bold text-slate-900">
                                Generator Pesan WhatsApp Otomatis
                              </h2>
                              <p className="text-[11px] text-slate-500">
                                Pilih gaya sapaan, tambah banyak nama tamu
                                dipisah koma, lalu kirim 1-klik.
                              </p>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Terbuka
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {(Object.keys(WA_PRESETS) as WaPresetId[]).map(
                              (presetKey) => (
                                <button
                                  key={presetKey}
                                  type="button"
                                  onClick={() =>
                                    setContent((prev) => ({
                                      ...prev,
                                      wa_template: {
                                        preset: presetKey,
                                        body: WA_PRESETS[presetKey],
                                      },
                                    }))
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[11px] transition cursor-pointer ${
                                    content.wa_template.preset === presetKey
                                      ? "font-semibold bg-slate-900 text-white"
                                      : "font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                                  }`}
                                >
                                  {WA_PRESET_LABELS[presetKey]}
                                </button>
                              ),
                            )}
                          </div>

                          <textarea
                            rows={4}
                            value={content.wa_template.body}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                wa_template: {
                                  ...prev.wa_template,
                                  body: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed focus:outline-none focus:bg-white focus:border-slate-900"
                          />

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={bulkGuestRaw}
                              onChange={(e) => setBulkGuestRaw(e.target.value)}
                              placeholder="Ketik nama tamu (pisahkan koma untuk banyak tamu sekaligus)"
                              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAddBulkGuests()}
                              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shrink-0 cursor-pointer"
                            >
                              + Tambah
                            </button>
                          </div>

                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {guests.map((guest) => (
                              <div
                                key={guest.id}
                                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold truncate">
                                    {guest.name}
                                  </div>
                                  <div
                                    className={`text-[10px] ${
                                      guest.is_sent
                                        ? "text-emerald-700 font-medium"
                                        : "text-slate-400"
                                    }`}
                                  >
                                    {guest.is_sent
                                      ? "Sudah disalin / dikirim"
                                      : "Siap dikirim"}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyOrSendWa(guest, false)
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold cursor-pointer"
                                  >
                                    Salin Pesan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyOrSendWa(guest, true)
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Kirim WA
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Tautan Pratinjau Draf 48 Jam (noindex, tanpa og:image) */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-900">
                              Tautan Pratinjau Draf 48 Jam
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Dilengkapi watermark diagonal &amp; tanpa{" "}
                              <code>og:image</code> untuk dicek bersama pasangan
                              sebelum bayar.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(
                                `/api/invitations/${encodeURIComponent(invitationId)}/preview-token`,
                                { method: "POST" },
                              );
                              if (res.ok) {
                                const data = (await res.json()) as {
                                  previewToken?: string;
                                };
                                if (data.previewToken) {
                                  setPreviewToken(data.previewToken);
                                  showToast(
                                    "Token pratinjau 48 jam diperbarui",
                                  );
                                }
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:border-slate-900 cursor-pointer"
                          >
                            Reset Token 48j
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="flex-1 min-w-0 truncate rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700">
                            {`/preview/${slug}?token=${previewToken}`}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              const fullUrl = `${window.location.origin}/preview/${encodeURIComponent(slug)}?token=${encodeURIComponent(previewToken)}`;
                              if (navigator.clipboard?.writeText) {
                                void navigator.clipboard.writeText(fullUrl);
                              }
                              showToast("Tautan pratinjau 48 jam disalin");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Salin
                          </button>
                          <a
                            href={`/preview/${encodeURIComponent(slug)}?token=${encodeURIComponent(previewToken)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-800"
                          >
                            Buka
                          </a>
                        </div>
                      </div>

                      {/* Pre-Publish Checklist & Ringkasan Paket */}
                      <div className="pt-4 border-t border-slate-100 space-y-3">
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <div className="text-xs font-bold text-slate-900">
                            Pre-Publish Checklist (Validasi Kesiapan)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                            {prePublishChecks.map((chk) => (
                              <div
                                key={chk.label}
                                className={`flex items-center gap-1.5 ${
                                  chk.ok ? "text-emerald-700" : "text-amber-700"
                                }`}
                              >
                                <span className="font-bold">
                                  {chk.ok ? "✓" : "!"}
                                </span>
                                <span>{chk.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {(
                            [
                              {
                                id: "lite",
                                title: `Lite · ${formatRupiah(prices.LITE_IDR)}`,
                                sub: "Aktif 1 tahun · Watermark",
                              },
                              {
                                id: "pro",
                                title: `Pro · ${formatRupiah(prices.PRO_IDR)}`,
                                sub: "1 tahun · Bebas watermark + 3D",
                              },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setTier(opt.id)}
                              className={`p-3 rounded-xl text-left transition cursor-pointer ${
                                tier === opt.id
                                  ? "border-2 border-slate-900 bg-slate-50"
                                  : "border border-slate-200 bg-white"
                              }`}
                            >
                              <div className="text-xs font-bold text-slate-900">
                                {opt.title}
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                {opt.sub}
                              </div>
                            </button>
                          ))}
                        </div>

                        <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedBumpQr}
                            onChange={(e) =>
                              setSelectedBumpQr(e.target.checked)
                            }
                            className="rounded"
                          />
                          <span>
                            <strong>
                              + Buku Tamu QR Check-in Meja Resepsionis
                            </strong>{" "}
                            (+
                            {formatRupiah(prices.ORDER_BUMP_QR_IDR)})
                          </span>
                        </label>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={voucherInput}
                            onChange={(e) => {
                              setVoucherInput(e.target.value.toUpperCase());
                              setVoucherApplied(false);
                              setVoucherDiscount(0);
                            }}
                            placeholder="Punya kode promo? Ketik di sini"
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs uppercase"
                          />
                          <button
                            type="button"
                            disabled={voucherChecking}
                            onClick={() => void handleApplyVoucher()}
                            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {voucherChecking
                              ? "Mengecek…"
                              : voucherApplied
                                ? "Terpakai ✓"
                                : "Pakai"}
                          </button>
                        </div>

                        <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1 w-full">
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("qris")}
                            className={`flex-1 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                              paymentMethod === "qris"
                                ? "font-semibold bg-white text-slate-900 shadow-xs"
                                : "font-medium text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            QRIS (Default · Rp0 Biaya Admin)
                          </button>
                          {!isManualPaymentMode() && (
                            <button
                              type="button"
                              onClick={() => setPaymentMethod("va")}
                              className={`flex-1 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                                paymentMethod === "va"
                                  ? "font-semibold bg-white text-slate-900 shadow-xs"
                                  : "font-medium text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              Virtual Account (+
                              {formatRupiah(PRICING.VA_ADMIN_FEE_IDR)})
                            </button>
                          )}
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[10px] text-slate-300">
                              {status === "active" || status === "expired"
                                ? `Perpanjangan +1 Tahun (${paymentMethod.toUpperCase()})`
                                : `Total Aktivasi 1 Tahun (${paymentMethod.toUpperCase()})`}
                            </div>
                            <div className="text-base font-bold tabular-nums">
                              {formatRupiah(estimatedCheckoutIdr)}
                            </div>
                            {expiresAt && status === "active" && (
                              <div className="text-[10px] text-emerald-300 mt-0.5">
                                Aktif s/d {expiresAt.slice(0, 10)}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={checkoutBusy}
                            onClick={() => void handleStartCheckout()}
                            className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 disabled:opacity-50 transition cursor-pointer"
                          >
                            {checkoutBusy
                              ? "Memproses..."
                              : status === "active" || status === "expired"
                                ? "Perpanjang +1 Thn"
                                : `Bayar ${paymentMethod.toUpperCase()}`}
                          </button>
                        </div>

                        {status === "draft" && (
                          <div className="p-3.5 rounded-2xl bg-emerald-950 text-white flex items-center justify-between gap-3">
                            <div>
                              <div className="text-[10px] text-emerald-300">
                                Khusus Akun Reseller / Wedding Organizer
                              </div>
                              <div className="text-xs sm:text-sm font-bold">
                                Aktifkan Klien White-Label (Potong 1 Saldo Kuota
                                WO)
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={checkoutBusy}
                              onClick={() => void handleActivateViaWoQuota()}
                              className="px-3.5 py-2 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-bold hover:bg-emerald-300 disabled:opacity-50 shrink-0 cursor-pointer"
                            >
                              Aktifkan (-1 Kuota)
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Preview Bubble WhatsApp Open Graph */}
                      <div className="pt-4 border-t border-slate-100 space-y-2.5">
                        <div className="text-xs font-bold text-slate-900">
                          Pratinjau Tampilan Tautan di WhatsApp (Open Graph)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={content.meta.og_title}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                meta: {
                                  ...prev.meta,
                                  og_title: e.target.value,
                                },
                              }))
                            }
                            placeholder="Judul OG WhatsApp"
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            value={content.meta.og_description}
                            onChange={(e) =>
                              setContent((prev) => ({
                                ...prev,
                                meta: {
                                  ...prev.meta,
                                  og_description: e.target.value,
                                },
                              }))
                            }
                            placeholder="Deskripsi OG WhatsApp"
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          />
                        </div>

                        <div className="p-3 rounded-2xl bg-[#E7FFDB] border border-emerald-200 max-w-sm">
                          <div className="flex gap-2.5 bg-white/90 rounded-xl p-2 border border-emerald-100 items-center">
                            <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400">
                              {content.cover.photo_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={content.cover.photo_url}
                                  alt="OG"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                "OG"
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {content.meta.og_title ||
                                  `Undangan ${coupleTitle}`}
                              </div>
                              <div className="text-[10px] text-slate-600 line-clamp-2">
                                {content.meta.og_description}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                vowli.art/{slug}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 9: BUKU TAMU / RSVP ==================== */}
                  {showTab(9) && (
                    <div className="space-y-4">
                      {status !== "active" ? (
                        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2.5">
                          <div className="text-sm font-bold text-amber-900">
                            Buku Tamu &amp; Moderasi RSVP Belum Aktif
                          </div>
                          <p className="text-xs text-amber-800 max-w-md mx-auto leading-relaxed">
                            Untuk mencegah penggunaan undangan sebelum
                            pembayaran selesai, fitur Buku Tamu Digital,
                            konfirmasi kehadiran tamu, dan Export CSV terkunci
                            pada status Draf.
                          </p>
                          <button
                            type="button"
                            onClick={() => goToStep(6)}
                            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                          >
                            Lihat Paket Aktivasi
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h2 className="text-sm font-bold text-slate-900">
                                Rekap &amp; Moderasi Buku Tamu / RSVP
                              </h2>
                              <p className="text-xs text-slate-500">
                                Pantau total Pax hadir, sembunyikan pesan spam,
                                dan unduh CSV untuk katering.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={handleExportRsvpCsv}
                              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                            >
                              Export CSV
                            </button>
                          </div>

                          <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                              <div className="text-base font-bold">
                                {rsvps.length}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Ucapan
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                              <div className="text-base font-bold text-emerald-700">
                                {totalPaxHadir} Org
                              </div>
                              <div className="text-[10px] text-emerald-700">
                                Total Pax Hadir
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                              <div className="text-base font-bold text-amber-700">
                                {
                                  rsvps.filter((r) => r.attendance === "Ragu")
                                    .length
                                }
                              </div>
                              <div className="text-[10px] text-amber-700">
                                Ragu
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                              <div className="text-base font-bold text-rose-700">
                                {
                                  rsvps.filter(
                                    (r) => r.attendance === "Tidak Hadir",
                                  ).length
                                }
                              </div>
                              <div className="text-[10px] text-rose-700">
                                Tidak
                              </div>
                            </div>
                          </div>

                          {rsvps.length === 0 ? (
                            <div className="p-5 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                              Belum ada konfirmasi RSVP yang masuk.
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                              {rsvps.map((r) => (
                                <div
                                  key={r.id}
                                  className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${
                                    r.is_hidden
                                      ? "border-slate-200 bg-slate-100 opacity-70"
                                      : "border-slate-200 bg-white"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900">
                                      {r.guest_name}{" "}
                                      <span className="font-medium text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 ml-1">
                                        {r.attendance} · {r.pax} org
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-600 mt-0.5">
                                      {r.message}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleHideRsvp(r.id)}
                                      className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                                    >
                                      {r.is_hidden
                                        ? "Tampilkan"
                                        : "Sembunyikan"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRsvp(r.id)}
                                      className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Hapus
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Kolom Kanan (5 Kolom): Live Smartphone Preview via Theme Registry */}
            <div
              className={`${
                previewOpen
                  ? "fixed inset-0 z-50 flex bg-slate-100 overflow-y-auto p-4"
                  : "hidden"
              } lg:static lg:z-auto lg:flex lg:bg-transparent lg:overflow-visible lg:p-0 lg:col-span-5 flex-col items-center lg:sticky lg:top-20`}
            >
              <div className="w-full max-w-[375px]">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-semibold text-slate-600">
                    Live Preview · {selectedTheme.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(false)}
                      className="lg:hidden text-[11px] font-bold text-white bg-slate-900 px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      onClick={() => setForceOpenCover((prev) => !prev)}
                      className="text-[11px] font-semibold text-slate-900 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-slate-200 cursor-pointer"
                    >
                      {forceOpenCover ? "Layar Sampul" : "Lihat Isi"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewOpen(false);
                        setStudioView("full");
                      }}
                      className="text-[11px] font-semibold text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Penuh
                    </button>
                  </div>
                </div>

                <div className="rounded-[2.5rem] p-2.5 bg-slate-900 shadow-xl border-4 border-slate-800">
                  <div className="relative rounded-[2rem] overflow-hidden h-[min(660px,calc(100dvh-170px))] lg:h-[660px] bg-white">
                    <div className="h-full overflow-y-auto no-scrollbar">
                      <SelectedThemeComponent
                        content={content}
                        guestName={guestToPreview}
                        mode={status === "active" ? "public" : "preview"}
                        rsvpEnabled={status === "active"}
                        rsvps={visibleRsvpsForPreview}
                        footerBrand={footerBrandProp}
                        forceOpenCover={forceOpenCover}
                        onCoverOpen={() => setForceOpenCover(true)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== VIEW 2: PREVIEW LAYAR PENUH ==================== */}
        {studioView === "full" && (
          <div className="flex flex-col items-center">
            <div className="w-full max-w-[430px] mb-3 flex items-center justify-between gap-2">
              <div className="flex-1 truncate text-xs font-mono-tabular bg-white border border-slate-200 px-3 py-2 rounded-xl text-slate-500">
                {status === "active"
                  ? `vowli.art/${slug}?to=${encodeURIComponent(guestToPreview)}`
                  : `vowli.art/preview/${slug}?token=draft-48h (noindex · terkunci)`}
              </div>
              <button
                type="button"
                onClick={() => setStudioView("builder")}
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Kembali ke Builder
              </button>
            </div>

            <div className="w-full max-w-[430px] rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-white">
              <SelectedThemeComponent
                content={content}
                guestName={guestToPreview}
                mode={status === "active" ? "public" : "preview"}
                rsvpEnabled={status === "active"}
                rsvps={visibleRsvpsForPreview}
                footerBrand={footerBrandProp}
              />
            </div>
          </div>
        )}

        {/* ==================== VIEW 3: INSPEKTOR KONTRAK JSON ==================== */}
        {studioView === "json" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Kontrak Data `invitations.content_json`
                </h2>
                <p className="text-xs text-slate-500">
                  Payload terstruktur 10 seksi yang dibaca oleh Theme Engine
                  tanpa ketergantungan ke UI Studio Builder.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard?.writeText) {
                    void navigator.clipboard.writeText(
                      JSON.stringify(content, null, 2),
                    );
                    showToast("JSON berhasil disalin");
                  }
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Salin JSON
              </button>
            </div>
            <pre className="bg-slate-950 text-slate-200 p-4 rounded-xl text-xs font-mono-tabular overflow-x-auto max-h-[560px] leading-relaxed">
              {JSON.stringify(content, null, 2)}
            </pre>
          </div>
        )}
      </main>

      {/* Bilah bawah: jangkauan jempol */}
      {studioView === "builder" && !previewOpen && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-[1380px] mx-auto px-4 py-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => goToStep(step - 1)}
              className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="lg:hidden px-4 py-3 rounded-xl bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-900 cursor-pointer"
            >
              Lihat Preview
            </button>
            <div className="hidden lg:block flex-1 text-center text-xs text-slate-500 tabular-nums">
              Langkah {step} dari {BUILDER_STEPS.length} ·{" "}
              {saveStatus === "saving"
                ? "Menyimpan..."
                : saveStatus === "error"
                  ? "Gagal simpan"
                  : "Tersimpan otomatis"}
            </div>
            <button
              type="button"
              onClick={() => {
                if (step < BUILDER_STEPS.length) goToStep(step + 1);
                else setStudioView("full");
              }}
              className="flex-1 lg:flex-none lg:min-w-48 px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 cursor-pointer"
            >
              {step < BUILDER_STEPS.length ? "Lanjut" : "Lihat Hasil Akhir"}
            </button>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

function TurutMengundangSideList({
  title,
  names,
  onChange,
}: {
  title: string;
  names: string[];
  onChange: (next: string[]) => void;
}) {
  const canAdd = names.length < TURUT_MENGUNDANG_MAX_PER_SIDE;
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-semibold text-slate-700">{title}</div>
      {names.length === 0 && (
        <div className="text-[11px] text-slate-400">Belum ada nama.</div>
      )}
      {names.map((name, idx) => (
        <div key={idx} className="flex items-center gap-1.5">
          <input
            type="text"
            value={name}
            maxLength={160}
            onChange={(e) => {
              const next = [...names];
              next[idx] = e.target.value;
              onChange(next);
            }}
            placeholder="Contoh: Keluarga Besar Bapak Ahmad"
            aria-label={`${title} nama ke-${idx + 1}`}
            className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-slate-900"
          />
          <button
            type="button"
            onClick={() => onChange(names.filter((_, i) => i !== idx))}
            aria-label={`Hapus nama ke-${idx + 1}`}
            className="shrink-0 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            Hapus
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={!canAdd}
        onClick={() => onChange([...names, ""])}
        className="text-[11px] font-semibold text-slate-900 hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
      >
        {canAdd
          ? "+ Tambah nama"
          : `Maksimal ${TURUT_MENGUNDANG_MAX_PER_SIDE} nama`}
      </button>
    </div>
  );
}

function TurutMengundangEditor({
  value,
  brideNick,
  groomNick,
  groomFirst,
  onChange,
}: {
  value: TurutMengundang;
  brideNick: string;
  groomNick: string;
  groomFirst: boolean;
  onChange: (next: TurutMengundang) => void;
}) {
  const brideList = (
    <TurutMengundangSideList
      key="bride"
      title={`Dari pihak ${brideNick.trim() || "mempelai wanita"}`}
      names={value.bride_side}
      onChange={(next) => onChange({ ...value, bride_side: next })}
    />
  );
  const groomList = (
    <TurutMengundangSideList
      key="groom"
      title={`Dari pihak ${groomNick.trim() || "mempelai pria"}`}
      names={value.groom_side}
      onChange={(next) => onChange({ ...value, groom_side: next })}
    />
  );

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-slate-800">
            Turut Mengundang
          </div>
          <div className="text-[11px] text-slate-500">
            Nama keluarga, kerabat, atau rekan yang ikut mengundang. Tampil di
            bagian penutup undangan.
          </div>
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
            className="rounded"
          />
          <span>Tampilkan</span>
        </label>
      </div>

      {value.enabled && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {groomFirst ? [groomList, brideList] : [brideList, groomList]}
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-700">
              Catatan tambahan (opsional)
            </div>
            <textarea
              rows={2}
              value={value.text}
              maxLength={1000}
              onChange={(e) => onChange({ ...value, text: e.target.value })}
              placeholder="Contoh: Segenap keluarga besar kedua mempelai"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
        </>
      )}
    </div>
  );
}
