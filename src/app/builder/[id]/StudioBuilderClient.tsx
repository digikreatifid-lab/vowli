"use client";

import { trackPixel } from "@/lib/analytics/metaPixel";
import { getAdminWhatsappNumber, isManualPaymentMode } from "@/lib/payments/mode";
import {
  DEFAULT_PRICE_TABLE,
  type PriceTable,
} from "@/lib/payments/priceTable";
import Link from "next/link";
import { CircleHelp, Eye, Lock, MessageCircle, Rocket } from "lucide-react";
import { VowliMark } from "@/components/brand/VowliLogo";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { TIER_LABEL, tierAllows } from "@/lib/tiers";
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
    short: "Profil",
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

  // Draf yang memilih tema Gold (adat) otomatis diarahkan ke paket Gold saat aktivasi.
  useEffect(() => {
    if (status === "draft" && !tierAllows(tier, selectedTheme.minTier)) {
      setTier(selectedTheme.minTier);
    }
  }, [selectedTheme.minTier, status, tier]);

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
        : tier === "gold"
          ? prices.GOLD_IDR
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
        setTier("gold");
        setStatus("active");
        setPublishedAt(nowIso);
        setExpiresAt(nextExpIso);

        const list = loadLocalInvitations();
        saveLocalInvitations(
          list.map((rec) =>
            rec.id === invitationId
              ? {
                  ...rec,
                  tier: "gold",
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

      setTier("gold");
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
    <div className="min-h-screen flex flex-col bg-vowli-canvas text-vowli-ink">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-vowli-line">
        <div className="max-w-[1380px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/dashboard"
              aria-label="Kembali ke Dashboard"
              className="vowli-ui inline-flex items-center gap-2 h-11 pr-3 -ml-1 pl-1 rounded-control text-sm font-semibold text-vowli-ink hover:bg-vowli-canvas shrink-0"
            >
              <VowliMark size={26} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <span aria-hidden className="hidden sm:block w-px h-6 bg-vowli-line" />
            <div className="truncate">
              <div className="text-sm font-bold tracking-tight text-vowli-ink truncate">
                {coupleTitle}
              </div>
              <div className="text-xs text-vowli-muted hidden sm:block truncate">
                vowli.art/{slug} · {selectedTheme.name}
              </div>
            </div>
          </div>

          <nav
            aria-label="Mode Studio"
            className="hidden sm:flex items-center bg-vowli-line/70 p-1 rounded-control gap-1"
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
                  className={`px-3 py-1.5 rounded-field text-xs transition cursor-pointer ${
                    studioView === v.id
                      ? "font-semibold bg-white text-vowli-ink shadow-xs"
                      : "font-medium text-vowli-muted hover:text-vowli-ink"
                  }`}
                >
                  {v.label}
                </button>
              ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <span
              role="status"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-vowli-muted"
            >
              <span
                aria-hidden
                className={`w-2 h-2 rounded-full ${
                  saveStatus === "saving"
                    ? "bg-vowli-warn animate-pulse"
                    : saveStatus === "error"
                      ? "bg-vowli-err"
                      : saveStatus === "offline_backup"
                        ? "bg-vowli-warn"
                        : "bg-vowli-ok"
                }`}
              />
              {saveStatus === "saving"
                ? "Menyimpan..."
                : saveStatus === "offline_backup"
                  ? "Cadangan lokal aktif"
                  : saveStatus === "error"
                    ? "Gagal simpan"
                    : "Tersimpan otomatis"}
            </span>

            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                status === "active"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-vowli-gate text-amber-900 border-vowli-gate-line"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  status === "active" ? "bg-vowli-ok" : "bg-amber-500"
                }`}
              />
              {status === "active"
                ? `Aktif (${tier.toUpperCase()})`
                : "Draft (Preview)"}
            </span>
            <HelpMenu
              title={coupleTitle}
              slug={slug}
            />
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="vowli-ui lg:hidden inline-flex items-center gap-1.5 h-11 px-3.5 rounded-control border border-vowli-line bg-white text-sm font-semibold text-vowli-ink cursor-pointer"
            >
              <Eye size={16} aria-hidden /> Preview HP
            </button>
            {status !== "active" && (
              <button
                type="button"
                onClick={() => {
                  setStudioView("builder");
                  goToStep(6);
                }}
                className="vowli-ui hidden sm:inline-flex items-center gap-1.5 h-11 px-4 rounded-control bg-vowli-gold text-white text-sm font-bold hover:bg-[#a98649] cursor-pointer"
              >
                <Rocket size={16} aria-hidden /> Publikasikan
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Banner Pemulihan Cadangan Lokal atau Error Auto-Save */}
      {(recoveryBackup || autosaveError) && (
        <div className="max-w-[1380px] w-full mx-auto px-4 pt-4 space-y-2">
          {recoveryBackup && (
            <div className="p-3.5 rounded-control bg-vowli-gate border border-vowli-gate-line flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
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
                  className="px-3 py-1.5 rounded-field bg-vowli-ink text-white font-semibold cursor-pointer"
                >
                  Pulihkan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearDraftBackup(invitationId);
                    setRecoveryBackup(null);
                  }}
                  className="px-3 py-1.5 rounded-field border border-vowli-gate-line font-semibold cursor-pointer"
                >
                  Abaikan
                </button>
              </div>
            </div>
          )}

          {autosaveError && (
            <div className="p-3 rounded-control bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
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
              <div className="bg-white rounded-card border border-vowli-line px-3 pt-3 pb-2.5 shadow-xs">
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
                                ? "bg-vowli-ink text-white ring-4 ring-vowli-ink/10"
                                : done
                                  ? "bg-vowli-ok text-white"
                                  : "bg-vowli-line/70 text-vowli-muted"
                            }`}
                          >
                            {done ? "✓" : st.num}
                          </span>
                          <span
                            className={`text-xs leading-tight truncate max-w-full ${
                              active
                                ? "font-bold text-vowli-ink"
                                : "font-medium text-vowli-muted"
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
                <div className="text-xs font-semibold text-vowli-gold-deep vowli-num">
                  Langkah {step} dari {BUILDER_STEPS.length}
                </div>
                <h1 className="font-editorial text-2xl sm:text-[28px] font-bold text-vowli-ink leading-tight mt-0.5">
                  {currentStep.title}
                </h1>
                <p className="text-sm text-vowli-muted mt-1">
                  {currentStep.hint}
                </p>
              </div>

              <div className="bg-white rounded-card border border-vowli-line p-4 sm:p-5 shadow-xs">
                <div className="space-y-7 [&>*+*]:border-t [&>*+*]:border-vowli-line [&>*+*]:pt-7">
                  {/* ==================== TAB 1: SAMPUL & SEKSI ==================== */}
                  {showTab(1) && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-vowli-ink">
                              Slug URL
                            </label>
                            {isSlugLocked && (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                Terkunci (Aktif)
                              </span>
                            )}
                          </div>
                          <div className="flex min-h-11 rounded-control border border-vowli-line overflow-hidden focus-within:border-vowli-royal focus-within:ring-2 focus-within:ring-vowli-royal/15">
                            <span className="bg-vowli-canvas px-2.5 py-2 text-xs flex items-center text-vowli-muted border-r border-vowli-line">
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
                                  ? "bg-vowli-line/70 text-vowli-muted cursor-not-allowed"
                                  : "bg-white"
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
                            Simulasi Nama Tamu (`?to=`)
                          </label>
                          <input
                            type="text"
                            value={guestToPreview}
                            onChange={(e) => setGuestToPreview(e.target.value)}
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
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
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-vowli-ink">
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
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
                            className="block w-full text-xs text-vowli-muted file:mr-2.5 file:py-2 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-vowli-line/70 file:text-vowli-ink hover:file:bg-vowli-line/70"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-vowli-ink">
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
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
                            className="block w-full text-xs text-vowli-muted file:mr-2.5 file:py-2 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-vowli-line/70 file:text-vowli-ink hover:file:bg-vowli-line/70"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>
                      </div>

                      {/* BGM: cukup link YouTube */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-vowli-ink">
                            Musik Latar (BGM)
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-vowli-ink cursor-pointer">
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
                              className="sm:col-span-9 rounded-field border border-vowli-line bg-white min-h-11 px-2.5 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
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
                              className="sm:col-span-3 rounded-field border border-vowli-line bg-white min-h-11 px-2.5 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                            />
                            <div
                              className={`sm:col-span-12 text-xs ${
                                !content.bgm.youtube_url
                                  ? "text-vowli-muted"
                                  : content.bgm.youtube_id
                                    ? "font-semibold text-emerald-700"
                                    : "text-vowli-err"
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
                      <details className="group rounded-control border border-vowli-line bg-vowli-canvas/60">
                        <summary className="cursor-pointer select-none list-none px-3.5 py-3 flex items-center justify-between text-xs font-bold text-vowli-ink">
                          <span>
                            Pengaturan lanjutan (efek gerak &amp; bagian
                            undangan)
                          </span>
                          <span className="text-vowli-muted group-open:rotate-180 transition">
                            ▾
                          </span>
                        </summary>
                        <div className="px-3.5 pb-3.5 space-y-3">
                          <div className="p-3 rounded-control bg-vowli-canvas border border-vowli-line flex items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-bold text-vowli-ink">
                                Efek Gerak 3D
                              </div>
                              <div className="text-xs text-vowli-muted">
                                Mengaktifkan gerbang 3D sampul, parallax botani,
                                dan kartu rekening tilt.
                              </div>
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-vowli-ink cursor-pointer shrink-0">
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
                          <div className="pt-3 border-t border-vowli-line">
                            <div className="text-xs font-semibold text-vowli-ink mb-2">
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
                                    className={`flex items-center gap-2 p-2 rounded-control border text-xs cursor-pointer ${
                                      checked
                                        ? "border-vowli-ink bg-vowli-canvas"
                                        : "border-vowli-line bg-white"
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
                                    <span className="font-medium text-vowli-ink truncate">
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
                        <h2 className="text-sm font-bold text-vowli-ink">
                          Kutipan &amp; Ayat Suci
                        </h2>
                        <p className="text-xs text-vowli-muted">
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
                              className={`px-3 py-1.5 rounded-field text-xs transition cursor-pointer ${
                                active
                                  ? "font-semibold bg-vowli-ink text-white"
                                  : "font-medium bg-vowli-line/70 text-vowli-ink hover:bg-vowli-line"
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
                              className={`text-left p-2.5 rounded-control border transition cursor-pointer ${
                                content.quote.ref === verse.ref
                                  ? "border-vowli-ink bg-vowli-canvas"
                                  : "border-vowli-line bg-white hover:border-vowli-ink"
                              }`}
                            >
                              <div className="text-xs font-bold text-vowli-ink">
                                {verse.ref}
                              </div>
                              <div className="text-xs text-vowli-muted line-clamp-2 mt-0.5">
                                {verse.text}
                              </div>
                            </button>
                          ),
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                          className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-vowli-ink">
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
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
                            className="block w-full text-xs text-vowli-muted file:mr-2.5 file:py-2 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-vowli-line/70 file:text-vowli-ink"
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
                          <h2 className="text-sm font-bold text-vowli-ink">
                            Profil Kedua Mempelai
                          </h2>
                          <p className="text-xs text-vowli-muted">
                            Urutan nama otomatis tersinkron ke sampul, hero,
                            pesan WA, dan penutup.
                          </p>
                        </div>
                        <div className="inline-flex bg-vowli-line/70 p-1 rounded-control gap-1">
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
                              className={`px-2.5 py-1 rounded-field text-xs transition cursor-pointer ${
                                content.couple_order === opt.id
                                  ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                  : "font-medium text-vowli-muted hover:text-vowli-ink"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {isCoupleFullNameLocked && (
                        <div className="p-3 rounded-control bg-vowli-gate border border-vowli-gate-line text-xs text-amber-900">
                          Nama lengkap mempelai terkunci setelah 7 hari
                          publikasi untuk menjaga keaslian undangan. Untuk
                          pasangan lain, gunakan tombol{" "}
                          <strong>+ Buat Undangan Baru</strong> di Dashboard.
                        </div>
                      )}

                      {/* Kartu Wanita */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-3">
                        <div className="text-xs font-bold text-vowli-ink">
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs disabled:bg-vowli-line/70"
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                            className="sm:col-span-2 rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                              className="flex-1 text-xs text-vowli-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-white file:text-vowli-ink"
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Kartu Pria */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-3">
                        <div className="text-xs font-bold text-vowli-ink">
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs disabled:bg-vowli-line/70"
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                            className="sm:col-span-2 rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                              className="flex-1 text-xs text-vowli-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-white file:text-vowli-ink"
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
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
                          <h2 className="text-sm font-bold text-vowli-ink">
                            Rangkaian Acara &amp; Siaran Langsung
                          </h2>
                          <p className="text-xs text-vowli-muted">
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
                          className="rounded-control border border-vowli-line bg-vowli-canvas px-3 py-1.5 text-xs font-semibold text-vowli-ink"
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
                            className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1 text-xs font-bold text-vowli-ink"
                              />
                              <label className="inline-flex items-center gap-1.5 text-xs text-vowli-muted cursor-pointer">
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="sm:col-span-2 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-vowli-ink">
                            Seksi Live Streaming YouTube
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-vowli-ink cursor-pointer">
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
                          className="w-full rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 5: LOVE STORY ==================== */}
                  {showTab(5) && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-bold text-vowli-ink">
                            Kisah Cinta (opsional)
                          </h2>
                          <p className="text-xs text-vowli-muted">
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
                          className="px-3 py-1.5 rounded-field bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] cursor-pointer"
                        >
                          + Bab Baru
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-vowli-ink">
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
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
                            className="block w-full text-xs text-vowli-muted file:mr-2.5 file:py-2 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-vowli-line/70 file:text-vowli-ink"
                          />
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-vowli-ink mb-1">
                            Rasio Foto Love Story
                          </div>
                          <div className="inline-flex bg-vowli-line/70 p-1 rounded-control gap-1 w-full">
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
                                className={`flex-1 py-1.5 rounded-field text-xs transition cursor-pointer ${
                                  content.love_story.photo_aspect === opt.id
                                    ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                    : "font-medium text-vowli-muted hover:text-vowli-ink"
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
                            className="p-3 rounded-control bg-vowli-canvas border border-vowli-line space-y-2"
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
                                className="flex-1 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs font-bold uppercase"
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
                                className="text-xs font-semibold text-vowli-err px-2 cursor-pointer"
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
                              className="w-full rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                            <h2 className="text-sm font-bold text-vowli-ink">
                              Galeri Foto &amp; Video Prewedding
                            </h2>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                                galleryFull
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-vowli-line/70 text-vowli-ink"
                              }`}
                            >
                              {content.gallery.photos.length} /{" "}
                              {MEDIA_LIMITS.MAX_GALLERY_PHOTOS} Foto
                            </span>
                          </div>
                          <p className="text-xs text-vowli-muted mt-0.5">
                            Maksimal {MEDIA_LIMITS.MAX_GALLERY_PHOTOS} file foto
                            (otomatis dikompresi ke WebP &lt; 300 KB di
                            browser).
                          </p>
                        </div>

                        <label
                          className={`px-3.5 py-1.5 rounded-field text-xs font-semibold transition ${
                            galleryFull || uploadingSlot === "gallery"
                              ? "bg-vowli-line/70 text-vowli-muted cursor-not-allowed"
                              : "bg-vowli-ink text-white hover:bg-[#1f2937] cursor-pointer"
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
                        <div className="p-6 rounded-control border border-dashed border-vowli-border text-center text-xs text-vowli-muted">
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
                              className="relative rounded-control overflow-hidden border border-vowli-line h-24"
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
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 text-white text-xs font-bold cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-vowli-line grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-7">
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <div className="text-xs font-semibold text-vowli-ink mb-1">
                            Format Tampilan Video
                          </div>
                          <div className="inline-flex bg-vowli-line/70 p-1 rounded-control gap-1 w-full">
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
                                className={`flex-1 py-1.5 rounded-field text-xs transition cursor-pointer ${
                                  content.gallery.video_aspect === opt.id
                                    ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                    : "font-medium text-vowli-muted hover:text-vowli-ink"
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
                          <h2 className="text-sm font-bold text-vowli-ink">
                            Amplop Digital &amp; Alamat Kado
                          </h2>
                          <p className="text-xs text-vowli-muted">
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
                          className="px-3 py-1.5 rounded-field bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] cursor-pointer"
                        >
                          + Rekening
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {content.gifts.banks.map((bankItem, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-control bg-vowli-canvas border border-vowli-line grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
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
                              className="sm:col-span-3 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs font-bold"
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
                              className="sm:col-span-4 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                              className="sm:col-span-4 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs font-mono-tabular"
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
                              className="sm:col-span-1 text-xs font-semibold text-vowli-err cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Kado Fisik */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-vowli-ink">
                            Kartu Kirim Kado Fisik (KADO)
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-vowli-ink cursor-pointer">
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>

                      {/* QRIS Pribadi */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-vowli-ink">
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-vowli-ink cursor-pointer">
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
                          className="block w-full text-xs text-vowli-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-white file:text-vowli-ink"
                        />
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 8: WA & PUBLIKASI ==================== */}
                  {showTab(8) && (
                    <div className="space-y-5">
                      {status !== "active" ? (
                        <ActivationGate
                          title="Sebar WhatsApp terbuka setelah undangan aktif"
                          body="Pesan WhatsApp massal dengan 4 gaya sapaan dan penerimaan RSVP dikunci selama undangan berstatus Draft. Aktifkan paket 1 tahun untuk membukanya."
                          benefits={[
                            "Kirim ke banyak tamu sekaligus, nama tamu terisi otomatis",
                            "RSVP dan ucapan tamu masuk ke Buku Tamu",
                          ]}
                          ghost={
                            <div className="space-y-3">
                              <div className="flex gap-1.5">
                                {["Formal", "Santai", "Islami", "Singkat"].map(
                                  (l) => (
                                    <span
                                      key={l}
                                      className="px-3 py-1.5 rounded-field text-xs bg-vowli-line"
                                    >
                                      {l}
                                    </span>
                                  ),
                                )}
                              </div>
                              <div className="rounded-control border border-vowli-line p-3 text-sm leading-relaxed">
                                Assalamualaikum, kepada Yth. Bapak/Ibu/Saudara/i
                                Nama Tamu, kami mengundang Anda ke acara
                                pernikahan kami. Buka undangan di tautan berikut.
                              </div>
                            </div>
                          }
                        />
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h2 className="text-sm font-bold text-vowli-ink">
                                Generator Pesan WhatsApp Otomatis
                              </h2>
                              <p className="text-xs text-vowli-muted">
                                Pilih gaya sapaan, tambah banyak nama tamu
                                dipisah koma, lalu kirim 1-klik.
                              </p>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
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
                                  className={`px-2.5 py-1 rounded-field text-xs transition cursor-pointer ${
                                    content.wa_template.preset === presetKey
                                      ? "font-semibold bg-vowli-ink text-white"
                                      : "font-medium bg-vowli-line/70 text-vowli-ink hover:bg-vowli-line"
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
                            className="w-full rounded-control border border-vowli-line bg-vowli-canvas min-h-11 px-3 py-2 text-sm leading-relaxed focus:outline-none focus:bg-white focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={bulkGuestRaw}
                              onChange={(e) => setBulkGuestRaw(e.target.value)}
                              placeholder="Ketik nama tamu (pisahkan koma untuk banyak tamu sekaligus)"
                              className="flex-1 rounded-control border border-vowli-line min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAddBulkGuests()}
                              className="px-3.5 py-2 rounded-control bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] shrink-0 cursor-pointer"
                            >
                              + Tambah
                            </button>
                          </div>

                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {guests.map((guest) => (
                              <div
                                key={guest.id}
                                className="flex items-center justify-between gap-2 p-2.5 rounded-control bg-vowli-canvas border border-vowli-line"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold truncate">
                                    {guest.name}
                                  </div>
                                  <div
                                    className={`text-xs ${
                                      guest.is_sent
                                        ? "text-emerald-700 font-medium"
                                        : "text-vowli-muted"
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
                                    className="px-2.5 py-1.5 rounded-field bg-white border border-vowli-border text-xs font-semibold cursor-pointer"
                                  >
                                    Salin Pesan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyOrSendWa(guest, true)
                                    }
                                    className="px-2.5 py-1.5 rounded-field bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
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
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-vowli-ink">
                              Tautan Pratinjau Draf 48 Jam
                            </div>
                            <p className="text-xs text-vowli-muted">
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
                            className="px-2.5 py-1 rounded-field border border-vowli-border bg-white text-xs font-semibold text-vowli-ink hover:border-vowli-ink cursor-pointer"
                          >
                            Reset Token 48j
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="flex-1 min-w-0 truncate rounded-field bg-white border border-vowli-line px-2.5 py-1.5 text-xs text-vowli-ink">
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
                            className="px-3 py-1.5 rounded-field bg-vowli-ink text-white text-xs font-semibold cursor-pointer"
                          >
                            Salin
                          </button>
                          <a
                            href={`/preview/${encodeURIComponent(slug)}?token=${encodeURIComponent(previewToken)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-field border border-vowli-border bg-white text-xs font-semibold text-vowli-ink"
                          >
                            Buka
                          </a>
                        </div>
                      </div>

                      {/* Pre-Publish Checklist & Ringkasan Paket */}
                      <div id="aktivasi-paket" className="pt-4 border-t border-vowli-line space-y-3 scroll-mt-20">
                        <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2">
                          <div className="text-xs font-bold text-vowli-ink">
                            Pre-Publish Checklist (Validasi Kesiapan)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                            {prePublishChecks.map((chk) => (
                              <div
                                key={chk.label}
                                className={`flex items-center gap-1.5 ${
                                  chk.ok ? "text-emerald-700" : "text-amber-900"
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

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
                              {
                                id: "gold",
                                title: `Gold · ${formatRupiah(prices.GOLD_IDR)}`,
                                sub: "Semua fitur Pro + tema adat Nusantara",
                              },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={!tierAllows(opt.id, selectedTheme.minTier)}
                              title={
                                tierAllows(opt.id, selectedTheme.minTier)
                                  ? undefined
                                  : `Tema ${selectedTheme.name} butuh paket ${TIER_LABEL[selectedTheme.minTier]}`
                              }
                              onClick={() => setTier(opt.id)}
                              className={`p-3 rounded-control text-left transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                tier === opt.id
                                  ? "border-2 border-vowli-ink bg-vowli-canvas"
                                  : "border border-vowli-line bg-white"
                              }`}
                            >
                              <div className="text-xs font-bold text-vowli-ink">
                                {opt.title}
                              </div>
                              <div className="text-xs text-vowli-muted mt-0.5">
                                {opt.sub}
                              </div>
                            </button>
                          ))}
                        </div>

                        <label className="flex items-center gap-2.5 p-2.5 rounded-control bg-vowli-gate border border-vowli-gate-line text-xs cursor-pointer">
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

                        <div
                          id="kode-voucher"
                          className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2"
                        >
                          <label
                            htmlFor="voucher-code-input"
                            className="block text-xs font-bold text-vowli-ink"
                          >
                            Kode Voucher / Promo
                          </label>
                          <div className="flex gap-2">
                            <input
                              id="voucher-code-input"
                              type="text"
                              value={voucherInput}
                              autoComplete="off"
                              autoCapitalize="characters"
                              spellCheck={false}
                              onChange={(e) => {
                                setVoucherInput(e.target.value.toUpperCase());
                                setVoucherApplied(false);
                                setVoucherDiscount(0);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleApplyVoucher();
                                }
                              }}
                              placeholder="Masukkan kode voucher"
                              className="flex-1 min-w-0 min-h-11 rounded-control border border-vowli-line bg-white px-3 py-2 text-sm uppercase placeholder:normal-case focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                            />
                            <button
                              type="button"
                              disabled={voucherChecking}
                              onClick={() => void handleApplyVoucher()}
                              className="px-4 min-h-11 rounded-control bg-vowli-ink text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {voucherChecking
                                ? "Mengecek…"
                                : voucherApplied
                                  ? "Terpakai ✓"
                                  : "Pakai"}
                            </button>
                          </div>
                          {voucherApplied && voucherDiscount > 0 && (
                            <p className="text-xs font-semibold text-emerald-700">
                              Voucher {voucherInput.trim().toUpperCase()}{" "}
                              diterapkan: hemat {formatRupiah(voucherDiscount)}
                            </p>
                          )}
                        </div>

                        <div className="inline-flex bg-vowli-line/70 p-1 rounded-control gap-1">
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
                              className={`px-2.5 py-1 rounded-field text-xs transition cursor-pointer ${
                                content.couple_order === opt.id
                                  ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                  : "font-medium text-vowli-muted hover:text-vowli-ink"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {isCoupleFullNameLocked && (
                        <div className="p-3 rounded-control bg-vowli-gate border border-vowli-gate-line text-xs text-amber-900">
                          Nama lengkap mempelai terkunci setelah 7 hari
                          publikasi untuk menjaga keaslian undangan. Untuk
                          pasangan lain, gunakan tombol{" "}
                          <strong>+ Buat Undangan Baru</strong> di Dashboard.
                        </div>
                      )}

                      {/* Kartu Wanita */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-3">
                        <div className="text-xs font-bold text-vowli-ink">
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs disabled:bg-vowli-line/70"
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                            className="sm:col-span-2 rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                              className="flex-1 text-xs text-vowli-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-white file:text-vowli-ink"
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Kartu Pria */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-3">
                        <div className="text-xs font-bold text-vowli-ink">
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs disabled:bg-vowli-line/70"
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                            className="sm:col-span-2 rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                              className="flex-1 text-xs text-vowli-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-white file:text-vowli-ink"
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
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
                          <h2 className="text-sm font-bold text-vowli-ink">
                            Rangkaian Acara &amp; Siaran Langsung
                          </h2>
                          <p className="text-xs text-vowli-muted">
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
                          className="rounded-control border border-vowli-line bg-vowli-canvas px-3 py-1.5 text-xs font-semibold text-vowli-ink"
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
                            className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1 text-xs font-bold text-vowli-ink"
                              />
                              <label className="inline-flex items-center gap-1.5 text-xs text-vowli-muted cursor-pointer">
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                                className="sm:col-span-2 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-vowli-ink">
                            Seksi Live Streaming YouTube
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-vowli-ink cursor-pointer">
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
                          className="w-full rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 5: LOVE STORY ==================== */}
                  {showTab(5) && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-bold text-vowli-ink">
                            Kisah Cinta (opsional)
                          </h2>
                          <p className="text-xs text-vowli-muted">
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
                          className="px-3 py-1.5 rounded-field bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] cursor-pointer"
                        >
                          + Bab Baru
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-vowli-ink">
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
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
                            className="block w-full text-xs text-vowli-muted file:mr-2.5 file:py-2 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-vowli-line/70 file:text-vowli-ink"
                          />
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-vowli-ink mb-1">
                            Rasio Foto Love Story
                          </div>
                          <div className="inline-flex bg-vowli-line/70 p-1 rounded-control gap-1 w-full">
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
                                className={`flex-1 py-1.5 rounded-field text-xs transition cursor-pointer ${
                                  content.love_story.photo_aspect === opt.id
                                    ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                    : "font-medium text-vowli-muted hover:text-vowli-ink"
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
                            className="p-3 rounded-control bg-vowli-canvas border border-vowli-line space-y-2"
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
                                className="flex-1 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs font-bold uppercase"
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
                                className="text-xs font-semibold text-vowli-err px-2 cursor-pointer"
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
                              className="w-full rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                            <h2 className="text-sm font-bold text-vowli-ink">
                              Galeri Foto &amp; Video Prewedding
                            </h2>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                                galleryFull
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-vowli-line/70 text-vowli-ink"
                              }`}
                            >
                              {content.gallery.photos.length} /{" "}
                              {MEDIA_LIMITS.MAX_GALLERY_PHOTOS} Foto
                            </span>
                          </div>
                          <p className="text-xs text-vowli-muted mt-0.5">
                            Maksimal {MEDIA_LIMITS.MAX_GALLERY_PHOTOS} file foto
                            (otomatis dikompresi ke WebP &lt; 300 KB di
                            browser).
                          </p>
                        </div>

                        <label
                          className={`px-3.5 py-1.5 rounded-field text-xs font-semibold transition ${
                            galleryFull || uploadingSlot === "gallery"
                              ? "bg-vowli-line/70 text-vowli-muted cursor-not-allowed"
                              : "bg-vowli-ink text-white hover:bg-[#1f2937] cursor-pointer"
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
                        <div className="p-6 rounded-control border border-dashed border-vowli-border text-center text-xs text-vowli-muted">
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
                              className="relative rounded-control overflow-hidden border border-vowli-line h-24"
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
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 text-white text-xs font-bold cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-vowli-line grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-7">
                          <label className="block text-xs font-semibold text-vowli-ink mb-1">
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
                            className="w-full rounded-control border border-vowli-line bg-white min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <div className="text-xs font-semibold text-vowli-ink mb-1">
                            Format Tampilan Video
                          </div>
                          <div className="inline-flex bg-vowli-line/70 p-1 rounded-control gap-1 w-full">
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
                                className={`flex-1 py-1.5 rounded-field text-xs transition cursor-pointer ${
                                  content.gallery.video_aspect === opt.id
                                    ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                    : "font-medium text-vowli-muted hover:text-vowli-ink"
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
                          <h2 className="text-sm font-bold text-vowli-ink">
                            Amplop Digital &amp; Alamat Kado
                          </h2>
                          <p className="text-xs text-vowli-muted">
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
                          className="px-3 py-1.5 rounded-field bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] cursor-pointer"
                        >
                          + Rekening
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {content.gifts.banks.map((bankItem, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-control bg-vowli-canvas border border-vowli-line grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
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
                              className="sm:col-span-3 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs font-bold"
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
                              className="sm:col-span-4 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs"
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
                              className="sm:col-span-4 rounded-field border border-vowli-line bg-white px-2.5 py-1.5 text-xs font-mono-tabular"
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
                              className="sm:col-span-1 text-xs font-semibold text-vowli-err cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Kado Fisik */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-vowli-ink">
                            Kartu Kirim Kado Fisik (KADO)
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-vowli-ink cursor-pointer">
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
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
                            className="rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>

                      {/* QRIS Pribadi */}
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-vowli-ink">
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
                                className="text-xs font-semibold text-vowli-err hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-vowli-ink cursor-pointer">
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
                          className="block w-full text-xs text-vowli-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-field file:border-0 file:text-xs file:font-semibold file:bg-white file:text-vowli-ink"
                        />
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 8: WA & PUBLIKASI ==================== */}
                  {showTab(8) && (
                    <div className="space-y-5">
                      {status !== "active" ? (
                        <ActivationGate
                          title="Sebar WhatsApp terbuka setelah undangan aktif"
                          body="Pesan WhatsApp massal dengan 4 gaya sapaan dan penerimaan RSVP dikunci selama undangan berstatus Draft. Aktifkan paket 1 tahun untuk membukanya."
                          benefits={[
                            "Kirim ke banyak tamu sekaligus, nama tamu terisi otomatis",
                            "RSVP dan ucapan tamu masuk ke Buku Tamu",
                          ]}
                          ghost={
                            <div className="space-y-3">
                              <div className="flex gap-1.5">
                                {["Formal", "Santai", "Islami", "Singkat"].map(
                                  (l) => (
                                    <span
                                      key={l}
                                      className="px-3 py-1.5 rounded-field text-xs bg-vowli-line"
                                    >
                                      {l}
                                    </span>
                                  ),
                                )}
                              </div>
                              <div className="rounded-control border border-vowli-line p-3 text-sm leading-relaxed">
                                Assalamualaikum, kepada Yth. Bapak/Ibu/Saudara/i
                                Nama Tamu, kami mengundang Anda ke acara
                                pernikahan kami. Buka undangan di tautan berikut.
                              </div>
                            </div>
                          }
                        />
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h2 className="text-sm font-bold text-vowli-ink">
                                Generator Pesan WhatsApp Otomatis
                              </h2>
                              <p className="text-xs text-vowli-muted">
                                Pilih gaya sapaan, tambah banyak nama tamu
                                dipisah koma, lalu kirim 1-klik.
                              </p>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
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
                                  className={`px-2.5 py-1 rounded-field text-xs transition cursor-pointer ${
                                    content.wa_template.preset === presetKey
                                      ? "font-semibold bg-vowli-ink text-white"
                                      : "font-medium bg-vowli-line/70 text-vowli-ink hover:bg-vowli-line"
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
                            className="w-full rounded-control border border-vowli-line bg-vowli-canvas min-h-11 px-3 py-2 text-sm leading-relaxed focus:outline-none focus:bg-white focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={bulkGuestRaw}
                              onChange={(e) => setBulkGuestRaw(e.target.value)}
                              placeholder="Ketik nama tamu (pisahkan koma untuk banyak tamu sekaligus)"
                              className="flex-1 rounded-control border border-vowli-line min-h-11 px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAddBulkGuests()}
                              className="px-3.5 py-2 rounded-control bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] shrink-0 cursor-pointer"
                            >
                              + Tambah
                            </button>
                          </div>

                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {guests.map((guest) => (
                              <div
                                key={guest.id}
                                className="flex items-center justify-between gap-2 p-2.5 rounded-control bg-vowli-canvas border border-vowli-line"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold truncate">
                                    {guest.name}
                                  </div>
                                  <div
                                    className={`text-xs ${
                                      guest.is_sent
                                        ? "text-emerald-700 font-medium"
                                        : "text-vowli-muted"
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
                                    className="px-2.5 py-1.5 rounded-field bg-white border border-vowli-border text-xs font-semibold cursor-pointer"
                                  >
                                    Salin Pesan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyOrSendWa(guest, true)
                                    }
                                    className="px-2.5 py-1.5 rounded-field bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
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
                      <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-vowli-ink">
                              Tautan Pratinjau Draf 48 Jam
                            </div>
                            <p className="text-xs text-vowli-muted">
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
                            className="px-2.5 py-1 rounded-field border border-vowli-border bg-white text-xs font-semibold text-vowli-ink hover:border-vowli-ink cursor-pointer"
                          >
                            Reset Token 48j
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="flex-1 min-w-0 truncate rounded-field bg-white border border-vowli-line px-2.5 py-1.5 text-xs text-vowli-ink">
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
                            className="px-3 py-1.5 rounded-field bg-vowli-ink text-white text-xs font-semibold cursor-pointer"
                          >
                            Salin
                          </button>
                          <a
                            href={`/preview/${encodeURIComponent(slug)}?token=${encodeURIComponent(previewToken)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-field border border-vowli-border bg-white text-xs font-semibold text-vowli-ink"
                          >
                            Buka
                          </a>
                        </div>
                      </div>

                      {/* Pre-Publish Checklist & Ringkasan Paket */}
                      <div id="aktivasi-paket" className="pt-4 border-t border-vowli-line space-y-3 scroll-mt-20">
                        <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-2">
                          <div className="text-xs font-bold text-vowli-ink">
                            Pre-Publish Checklist (Validasi Kesiapan)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                            {prePublishChecks.map((chk) => (
                              <div
                                key={chk.label}
                                className={`flex items-center gap-1.5 ${
                                  chk.ok ? "text-emerald-700" : "text-amber-900"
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

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
                              {
                                id: "gold",
                                title: `Gold · ${formatRupiah(prices.GOLD_IDR)}`,
                                sub: "Semua fitur Pro + tema adat Nusantara",
                              },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={!tierAllows(opt.id, selectedTheme.minTier)}
                              title={
                                tierAllows(opt.id, selectedTheme.minTier)
                                  ? undefined
                                  : `Tema ${selectedTheme.name} butuh paket ${TIER_LABEL[selectedTheme.minTier]}`
                              }
                              onClick={() => setTier(opt.id)}
                              className={`p-3 rounded-control text-left transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                tier === opt.id
                                  ? "border-2 border-vowli-ink bg-vowli-canvas"
                                  : "border border-vowli-line bg-white"
                              }`}
                            >
                              <div className="text-xs font-bold text-vowli-ink">
                                {opt.title}
                              </div>
                              <div className="text-xs text-vowli-muted mt-0.5">
                                {opt.sub}
                              </div>
                            </button>
                          ))}
                        </div>

                        <label className="flex items-center gap-2.5 p-2.5 rounded-control bg-vowli-gate border border-vowli-gate-line text-xs cursor-pointer">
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
                            className="flex-1 min-h-11 rounded-control border border-vowli-line bg-white px-3 py-2 text-sm uppercase placeholder:normal-case focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
                          />
                          <button
                            type="button"
                            disabled={voucherChecking}
                            onClick={() => void handleApplyVoucher()}
                            className="px-3.5 py-2 rounded-control border border-vowli-border text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {voucherChecking
                              ? "Mengecek…"
                              : voucherApplied
                                ? "Terpakai ✓"
                                : "Pakai"}
                          </button>
                        </div>

                        <div className="inline-flex bg-vowli-line/70 p-1 rounded-control gap-1 w-full">
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("qris")}
                            className={`flex-1 py-1.5 rounded-field text-xs transition cursor-pointer ${
                              paymentMethod === "qris"
                                ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                : "font-medium text-vowli-muted hover:text-vowli-ink"
                            }`}
                          >
                            QRIS (Default · Rp0 Biaya Admin)
                          </button>
                          {!isManualPaymentMode() && (
                            <button
                              type="button"
                              onClick={() => setPaymentMethod("va")}
                              className={`flex-1 py-1.5 rounded-field text-xs transition cursor-pointer ${
                                paymentMethod === "va"
                                  ? "font-semibold bg-white text-vowli-ink shadow-xs"
                                  : "font-medium text-vowli-muted hover:text-vowli-ink"
                              }`}
                            >
                              Virtual Account (+
                              {formatRupiah(PRICING.VA_ADMIN_FEE_IDR)})
                            </button>
                          )}
                        </div>

                        <div className="p-3.5 rounded-card bg-vowli-ink text-white flex items-center justify-between gap-3">
                          <div>
                            <div className="text-xs text-vowli-line">
                              {status === "active" || status === "expired"
                                ? `Perpanjangan +1 Tahun (${paymentMethod.toUpperCase()})`
                                : `Total Aktivasi 1 Tahun (${paymentMethod.toUpperCase()})`}
                            </div>
                            <div className="text-base font-bold tabular-nums">
                              {formatRupiah(estimatedCheckoutIdr)}
                            </div>
                            {expiresAt && status === "active" && (
                              <div className="text-xs text-emerald-300 mt-0.5">
                                Aktif s/d {expiresAt.slice(0, 10)}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={checkoutBusy}
                            onClick={() => void handleStartCheckout()}
                            className="px-5 h-11 rounded-control bg-vowli-gold text-white text-sm font-bold hover:bg-[#a98649] disabled:opacity-50 transition cursor-pointer"
                          >
                            {checkoutBusy
                              ? "Memproses..."
                              : status === "active" || status === "expired"
                                ? "Perpanjang +1 Thn"
                                : `Bayar ${paymentMethod.toUpperCase()}`}
                          </button>
                        </div>

                        {status === "draft" && (
                          <div className="p-3.5 rounded-card bg-emerald-950 text-white flex items-center justify-between gap-3">
                            <div>
                              <div className="text-xs text-emerald-300">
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
                              className="px-3.5 py-2 rounded-control bg-emerald-400 text-emerald-950 text-xs font-bold hover:bg-emerald-300 disabled:opacity-50 shrink-0 cursor-pointer"
                            >
                              Aktifkan (-1 Kuota)
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Preview Bubble WhatsApp Open Graph */}
                      <div className="pt-4 border-t border-vowli-line space-y-2.5">
                        <div className="text-xs font-bold text-vowli-ink">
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
                            className="rounded-control border border-vowli-line px-3 py-2 text-xs"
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
                            className="rounded-control border border-vowli-line px-3 py-2 text-xs"
                          />
                        </div>

                        <div className="p-3 rounded-card bg-[#E7FFDB] border border-emerald-200 max-w-sm">
                          <div className="flex gap-2.5 bg-white/90 rounded-control p-2 border border-emerald-100 items-center">
                            <div className="w-12 h-12 rounded-field overflow-hidden shrink-0 bg-vowli-line/70 flex items-center justify-center text-xs font-bold text-vowli-muted">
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
                              <div className="text-xs font-bold text-vowli-ink truncate">
                                {content.meta.og_title ||
                                  `Undangan ${coupleTitle}`}
                              </div>
                              <div className="text-xs text-vowli-muted line-clamp-2">
                                {content.meta.og_description}
                              </div>
                              <div className="text-xs text-vowli-muted truncate mt-0.5">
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
                        <ActivationGate
                          title="Buku Tamu dan RSVP terbuka setelah undangan aktif"
                          body="Supaya undangan tidak dipakai sebelum pembayaran selesai, Buku Tamu, konfirmasi kehadiran, dan ekspor CSV dikunci selama Draft."
                          benefits={[
                            "Total tamu hadir terhitung otomatis untuk katering",
                            "Sembunyikan pesan yang tidak pantas dan unduh CSV",
                          ]}
                          ghost={
                            <div className="space-y-2">
                              {[
                                ["Rina", "Hadir", "Selamat menempuh hidup baru!"],
                                ["Budi", "Hadir", "Barakallah, semoga sakinah."],
                                ["Sari", "Belum pasti", "Doa terbaik untuk kalian."],
                              ].map(([n, st, msg]) => (
                                <div
                                  key={n}
                                  className="rounded-control border border-vowli-line p-3"
                                >
                                  <div className="flex items-center justify-between text-sm font-semibold">
                                    <span>{n}</span>
                                    <span className="text-xs">{st}</span>
                                  </div>
                                  <p className="text-xs mt-1">{msg}</p>
                                </div>
                              ))}
                            </div>
                          }
                        />
                      ) : (
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h2 className="text-sm font-bold text-vowli-ink">
                                Rekap &amp; Moderasi Buku Tamu / RSVP
                              </h2>
                              <p className="text-xs text-vowli-muted">
                                Pantau total Pax hadir, sembunyikan pesan spam,
                                dan unduh CSV untuk katering.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={handleExportRsvpCsv}
                              className="px-3.5 py-2 rounded-control bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] cursor-pointer"
                            >
                              Export CSV
                            </button>
                          </div>

                          <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                            <div className="p-2.5 rounded-control bg-vowli-canvas border border-vowli-line">
                              <div className="text-base font-bold">
                                {rsvps.length}
                              </div>
                              <div className="text-xs text-vowli-muted">
                                Ucapan
                              </div>
                            </div>
                            <div className="p-2.5 rounded-control bg-emerald-50 border border-emerald-200">
                              <div className="text-base font-bold text-emerald-700">
                                {totalPaxHadir} Org
                              </div>
                              <div className="text-xs text-emerald-700">
                                Total Pax Hadir
                              </div>
                            </div>
                            <div className="p-2.5 rounded-control bg-vowli-gate border border-vowli-gate-line">
                              <div className="text-base font-bold text-amber-900">
                                {
                                  rsvps.filter((r) => r.attendance === "Ragu")
                                    .length
                                }
                              </div>
                              <div className="text-xs text-amber-900">
                                Ragu
                              </div>
                            </div>
                            <div className="p-2.5 rounded-control bg-rose-50 border border-rose-200">
                              <div className="text-base font-bold text-rose-700">
                                {
                                  rsvps.filter(
                                    (r) => r.attendance === "Tidak Hadir",
                                  ).length
                                }
                              </div>
                              <div className="text-xs text-rose-700">
                                Tidak
                              </div>
                            </div>
                          </div>

                          {rsvps.length === 0 ? (
                            <div className="p-5 rounded-control border border-dashed border-vowli-border text-center text-xs text-vowli-muted">
                              Belum ada konfirmasi RSVP yang masuk.
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                              {rsvps.map((r) => (
                                <div
                                  key={r.id}
                                  className={`p-3 rounded-control border flex items-start justify-between gap-2 ${
                                    r.is_hidden
                                      ? "border-vowli-line bg-vowli-line/70 opacity-70"
                                      : "border-vowli-line bg-white"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-vowli-ink">
                                      {r.guest_name}{" "}
                                      <span className="font-medium text-xs px-1.5 py-0.5 rounded bg-vowli-line/70 text-vowli-muted ml-1">
                                        {r.attendance} · {r.pax} org
                                      </span>
                                    </div>
                                    <p className="text-xs text-vowli-muted mt-0.5">
                                      {r.message}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleHideRsvp(r.id)}
                                      className="px-2 py-1 rounded-field border border-vowli-line text-xs font-semibold text-vowli-ink cursor-pointer"
                                    >
                                      {r.is_hidden
                                        ? "Tampilkan"
                                        : "Sembunyikan"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRsvp(r.id)}
                                      className="px-2 py-1 rounded-field bg-rose-50 text-vowli-err text-xs font-semibold cursor-pointer"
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
                  ? "fixed inset-0 z-50 flex bg-vowli-canvas overflow-y-auto p-4"
                  : "hidden"
              } lg:static lg:z-auto lg:flex lg:bg-transparent lg:overflow-visible lg:p-0 lg:col-span-5 flex-col items-center lg:sticky lg:top-20`}
            >
              <div className="w-full max-w-[375px]">
                <div className="flex items-center justify-between gap-2 mb-2 px-1">
                  <span className="hidden sm:block lg:block min-w-0 truncate text-xs font-semibold text-vowli-muted">
                    Live Preview · {selectedTheme.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(false)}
                      className="lg:hidden h-11 text-xs font-bold text-white bg-vowli-ink px-4 rounded-control cursor-pointer"
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      onClick={() => setForceOpenCover((prev) => !prev)}
                      className="h-11 lg:h-9 text-xs font-semibold text-vowli-ink bg-white border border-vowli-line px-3 rounded-control lg:rounded-field hover:border-vowli-ink cursor-pointer"
                    >
                      {forceOpenCover ? "Lihat Sampul" : "Lihat Isi"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewOpen(false);
                        setStudioView("full");
                      }}
                      className="h-11 lg:h-9 text-xs font-semibold text-vowli-ink bg-white border border-vowli-line px-3 rounded-control lg:rounded-field hover:border-vowli-ink cursor-pointer"
                    >
                      Buka Penuh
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
              <div className="flex-1 truncate text-xs font-mono-tabular bg-white border border-vowli-line px-3 py-2 rounded-control text-vowli-muted">
                {status === "active"
                  ? `vowli.art/${slug}?to=${encodeURIComponent(guestToPreview)}`
                  : `vowli.art/preview/${slug}?token=draft-48h (noindex · terkunci)`}
              </div>
              <button
                type="button"
                onClick={() => setStudioView("builder")}
                className="px-3.5 py-2 rounded-control bg-vowli-ink text-white text-xs font-semibold cursor-pointer"
              >
                Kembali ke Builder
              </button>
            </div>

            <div className="w-full max-w-[430px] rounded-modal overflow-hidden shadow-xl border border-vowli-line bg-white">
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
          <div className="bg-white rounded-card border border-vowli-line p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-vowli-ink">
                  Kontrak Data `invitations.content_json`
                </h2>
                <p className="text-xs text-vowli-muted">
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
                className="px-4 py-2 rounded-control bg-vowli-ink text-white text-xs font-semibold hover:bg-[#1f2937] cursor-pointer"
              >
                Salin JSON
              </button>
            </div>
            <pre className="bg-vowli-ink text-vowli-line p-4 rounded-control text-xs font-mono-tabular overflow-x-auto max-h-[560px] leading-relaxed">
              {JSON.stringify(content, null, 2)}
            </pre>
          </div>
        )}
      </main>

      {/* Bilah bawah: jangkauan jempol */}
      {studioView === "builder" && !previewOpen && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-vowli-line pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-[1380px] mx-auto px-4 py-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => goToStep(step - 1)}
              className="px-4 py-3 rounded-control border border-vowli-line text-sm font-semibold text-vowli-ink disabled:opacity-40 cursor-pointer"
            >
              Kembali
            </button>
            <div className="hidden lg:block flex-1 text-center text-xs text-vowli-muted tabular-nums">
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
              className="flex-1 lg:flex-none lg:min-w-48 px-5 py-3 rounded-control bg-vowli-ink text-white text-sm font-bold hover:bg-[#1f2937] cursor-pointer"
            >
              {step < BUILDER_STEPS.length ? "Lanjut" : "Lihat Hasil Akhir"}
            </button>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-control bg-vowli-ink text-white text-xs font-semibold shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

/** Bantuan: ikon kecil di bilah atas (tidak melayang di atas formulir). Membuka WhatsApp admin. */
function HelpMenu({ title, slug }: { title: string; slug: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const phone = getAdminWhatsappNumber();
  if (!phone) return null;
  const text = `Halo Admin Vowli, saya butuh bantuan untuk undangan ${title} (vowli.art/${slug}).`;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Bantuan"
        aria-expanded={open}
        className="vowli-ui w-11 h-11 grid place-items-center rounded-control text-vowli-muted hover:text-vowli-ink hover:bg-vowli-canvas cursor-pointer"
      >
        <CircleHelp size={20} aria-hidden />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Bantuan"
          className="fixed right-4 top-16 sm:absolute sm:right-0 sm:top-12 z-50 w-[calc(100vw-2rem)] max-w-72 rounded-card border border-vowli-line bg-white p-4 shadow-lg"
        >
          <div className="text-sm font-bold text-vowli-ink">Butuh bantuan?</div>
          <p className="text-xs text-vowli-muted mt-1 leading-relaxed">
            Tanya admin lewat WhatsApp. Nama pasangan dan alamat undangan Anda ikut terkirim agar
            kami bisa langsung membantu.
          </p>
          <a
            href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="vowli-ui mt-3 w-full h-11 inline-flex items-center justify-center gap-2 rounded-control bg-vowli-ink text-white text-sm font-semibold hover:bg-[#1f2937]"
          >
            <MessageCircle size={16} aria-hidden /> Chat admin di WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}


function ActivationGate({
  title,
  body,
  benefits,
  ghost,
}: {
  title: string;
  body: string;
  benefits: ReadonlyArray<string>;
  ghost: React.ReactNode;
}) {
  const toActivation = () => {
    const el = document.getElementById("aktivasi-paket");
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  return (
    <div className="relative overflow-hidden rounded-card border border-vowli-gate-line bg-white">
      <div
        aria-hidden
        inert
        className="absolute inset-0 p-4 overflow-hidden blur-[3px] opacity-60 select-none pointer-events-none"
      >
        {ghost}
      </div>
      <div className="relative flex items-center justify-center p-4 sm:p-6 bg-white/55 backdrop-blur-[2px]">
        <div className="w-full max-w-sm rounded-card bg-vowli-gate border border-vowli-gate-line p-4 shadow-md">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid place-items-center w-9 h-9 rounded-full bg-white border border-vowli-gate-line text-vowli-gold-deep shrink-0">
              <Lock size={16} aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-amber-950 leading-snug">
                {title}
              </div>
              <p className="text-xs text-amber-900 leading-relaxed mt-1">
                {body}
              </p>
            </div>
          </div>
          <ul className="mt-3 space-y-1 text-xs text-amber-950">
            {benefits.map((b) => (
              <li key={b} className="flex gap-2">
                <span aria-hidden className="text-vowli-gold-deep font-bold">
                  ✓
                </span>
                {b}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={toActivation}
            className="vowli-ui mt-3.5 w-full h-11 rounded-control bg-vowli-gold text-white text-sm font-bold hover:bg-[#a98649] cursor-pointer"
          >
            Lihat paket aktivasi
          </button>
        </div>
      </div>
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
      <div className="text-xs font-semibold text-vowli-ink">{title}</div>
      {names.length === 0 && (
        <div className="text-xs text-vowli-muted">Belum ada nama.</div>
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
            className="flex-1 min-w-0 rounded-field border border-vowli-line bg-white min-h-11 px-2.5 py-2 text-sm focus:outline-none focus:border-vowli-royal focus:ring-2 focus:ring-vowli-royal/15"
          />
          <button
            type="button"
            onClick={() => onChange(names.filter((_, i) => i !== idx))}
            aria-label={`Hapus nama ke-${idx + 1}`}
            className="shrink-0 rounded-field px-2 py-1.5 text-xs font-semibold text-vowli-err hover:bg-rose-50 cursor-pointer"
          >
            Hapus
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={!canAdd}
        onClick={() => onChange([...names, ""])}
        className="text-xs font-semibold text-vowli-ink hover:underline disabled:text-vowli-muted disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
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
    <div className="p-3.5 rounded-control bg-vowli-canvas border border-vowli-line space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-vowli-ink">
            Turut Mengundang
          </div>
          <div className="text-xs text-vowli-muted">
            Nama keluarga, kerabat, atau rekan yang ikut mengundang. Tampil di
            bagian penutup undangan.
          </div>
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-vowli-ink cursor-pointer shrink-0">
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
            <div className="text-xs font-semibold text-vowli-ink">
              Catatan tambahan (opsional)
            </div>
            <textarea
              rows={2}
              value={value.text}
              maxLength={1000}
              onChange={(e) => onChange({ ...value, text: e.target.value })}
              placeholder="Contoh: Segenap keluarga besar kedua mempelai"
              className="w-full rounded-field border border-vowli-line bg-white px-3 py-2 text-xs"
            />
          </div>
        </>
      )}
    </div>
  );
}
