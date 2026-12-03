import "server-only";
import { parseTier } from "@/lib/tiers";
import type { Metadata } from "next";
import { cache } from "react";
import { z } from "zod";
import { formatCoupleNickTitle, formatIndonesianDateLong } from "@/lib/format";
import { createSupabaseAnonPublicClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import {
  createDefaultInvitationContent,
  parseInvitationContent,
  sanitizePlainText,
} from "@/lib/validators";
import type { ThemeRsvpEntry } from "@/themes/types";
import type {
  PreviewInvitationPayload,
  PublicInvitationPayload,
  ResellerBrandPublic,
} from "@/types/invitation";

export const LOCAL_DEMO_PREVIEW_TOKEN = "00000000-0000-4000-8000-000000000048";

const uuidParamSchema = z.string().uuid();

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function parseResellerBrand(raw: unknown): ResellerBrandPublic | null {
  if (!isRecord(raw)) return null;
  const brandName = typeof raw.brand_name === "string" ? raw.brand_name.trim() : "";
  if (!brandName) return null;
  return {
    brand_name: brandName,
    logo_url: typeof raw.logo_url === "string" ? raw.logo_url : null,
    wa_number: typeof raw.wa_number === "string" ? raw.wa_number : null,
  };
}

export function sanitizeGuestQueryParam(rawTo: string | string[] | undefined): string {
  const first = Array.isArray(rawTo) ? rawTo[0] : rawTo;
  if (!first) return "Tamu Undangan";
  const cleaned = sanitizePlainText(first).slice(0, 100);
  return cleaned || "Tamu Undangan";
}

/**
 * Membangun Metadata SSR untuk halaman publik /[slug].
 * - Jika status === 'active': menghasilkan Open Graph lengkap (og:title, og:description, og:image)
 *   agar pratinjau link tampil rapi di grup & chat WhatsApp.
 * - Jika tidak ditemukan / expired: tanpa og:image.
 */
export function buildPublicInvitationMetadata(params: {
  invitation: PublicInvitationPayload | null;
  guestTo?: string;
  appBaseUrl?: string;
}): Metadata {
  const { invitation, guestTo } = params;
  const baseUrl = (
    params.appBaseUrl ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://vowli.art"
  ).replace(/\/+$/, "");

  if (!invitation) {
    return {
      title: "Undangan Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  if (invitation.status === "expired") {
    return {
      title: "Masa Aktif Undangan Berakhir",
      description: "Masa aktif tautan undangan digital ini telah berakhir.",
      robots: { index: false, follow: false },
    };
  }

  const content = invitation.content_json;
  const coupleTitle = formatCoupleNickTitle(content.couple, content.couple_order);
  const formattedDate = formatIndonesianDateLong(content.hero_date);

  const ogTitle =
    content.meta.og_title.trim() || `Undangan Pernikahan ${coupleTitle}`;

  const baseDesc =
    content.meta.og_description.trim() ||
    `Kami mengundang Bapak/Ibu/Saudara/i menghadiri acara pernikahan ${coupleTitle} pada ${formattedDate}.`;

  const cleanedGuest = guestTo ? sanitizePlainText(guestTo).slice(0, 80) : "";
  const ogDescription = cleanedGuest
    ? `Kepada Yth. ${cleanedGuest} — ${baseDesc}`
    : baseDesc;

  const canonicalUrl = `${baseUrl}/${encodeURIComponent(invitation.slug)}`;
  const coverImage = content.cover.photo_url;

  return {
    title: ogTitle,
    description: ogDescription,
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName: "Vowli Invitation",
      locale: "id_ID",
      type: "website",
      images: coverImage
        ? [
            {
              url: coverImage,
              width: 1200,
              height: 630,
              alt: ogTitle,
            },
          ]
        : [],
    },
  };
}

/**
 * Membangun Metadata Anti-Curang untuk /preview/[slug]?token=<uuid>:
 * - WAJIB robots: noindex, nofollow, noarchive
 * - WAJIB openGraph: null & twitter: null (TANPA og:image agar link pratinjau tidak layak disebar di WA)
 */
export function buildPreviewInvitationMetadata(slug: string): Metadata {
  return {
    title: `Pratinjau Draf (${slug}) — Belum Aktif`,
    description: "Tautan pratinjau draf sementara 48 jam. Belum aktif untuk disebarkan ke tamu.",
    robots: {
      index: false,
      follow: false,
      nocache: true,
      noarchive: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
        noarchive: true,
      },
    },
    openGraph: null,
    twitter: null,
  };
}

function buildBuiltinCitraDimasShowcase(): {
  invitation: PublicInvitationPayload;
  initialRsvps: ThemeRsvpEntry[];
} {
  const sample = createDefaultInvitationContent({
    theme_id: "moon-navy",
    hero_date: "2027-02-14",
  });
  sample.couple.bride.nick = "Citra";
  sample.couple.bride.full = "Citra Maharani Putri";
  sample.couple.bride.parents = "Putri Pertama Bapak H. Hendra Wijaya & Ibu Hj. Ratna Sari";
  sample.couple.bride.ig = "@citramaharani";
  sample.couple.bride.photo_url = "/images/demo/bride-portrait.webp";
  sample.couple.groom.nick = "Dimas";
  sample.couple.groom.full = "Dimas Aditya Pratama";
  sample.couple.groom.parents = "Putra Kedua Bapak Ir. Bambang Pratama & Ibu Dewi Kusuma";
  sample.couple.groom.ig = "@dimasaditya";
  sample.couple.groom.photo_url = "/images/demo/groom-portrait.webp";
  sample.cover.photo_url = "/images/demo/hero-couple.webp";
  sample.quote.photo_url = "/images/demo/veil-moment.webp";
  sample.love_story.photo_url = "/images/demo/garden-arch.webp";
  sample.closing.photo_url = "/images/demo/hero-couple.webp";
  sample.gallery.photos = [
    "/images/demo/hero-couple.webp",
    "/images/demo/veil-moment.webp",
    "/images/demo/garden-arch.webp",
    "/images/demo/rings-bouquet.webp",
    "/images/demo/bride-portrait.webp",
    "/images/demo/groom-portrait.webp",
  ];
  // Semua acara demo jatuh pada tanggal yang sama dengan sampul agar tidak membingungkan calon pembeli.
  sample.events = sample.events.map((eventItem) => ({ ...eventItem, date: sample.hero_date }));
  // Musik demo: lagu dari YouTube, mulai menit 1:47 (107 detik).
  sample.bgm = {
    ...sample.bgm,
    enabled: true,
    source: "youtube",
    youtube_url: "https://www.youtube.com/watch?v=JmIUdR_fob0",
    youtube_id: "JmIUdR_fob0",
    start_seconds: 107,
  };
  sample.meta.og_title = "Undangan Pernikahan Citra & Dimas";
  sample.meta.og_description =
    "Minggu, 14 Februari 2027 · The Dharmawangsa Jakarta Selatan.";

  return {
    invitation: {
      id: "00000000-0000-4000-8000-000000000001",
      slug: "citra-dimas",
      theme_id: "moon-navy",
      tier: "pro",
      status: "active",
      is_whitelabel: false,
      has_qr_checkin: true,
      reseller_brand: null,
      content_json: sample,
      published_at: "2026-11-24T08:00:00.000Z",
      expires_at: "2027-11-24T08:00:00.000Z",
    },
    initialRsvps: [
      {
        id: "demo-rsvp-1",
        guest_name: "Faris Nugraha & Istri",
        attendance: "Hadir",
        pax: 2,
        message: "Selamat menempuh hidup baru Citra & Dimas! Semoga selalu hangat dan penuh berkah.",
      },
      {
        id: "demo-rsvp-2",
        guest_name: "dr. Nadya Kusuma",
        attendance: "Hadir",
        pax: 2,
        message: "Ikut bahagia melihat perjalanan kalian hingga hari suci ini. Sampai jumpa di resepsi!",
      },
      {
        id: "demo-rsvp-3",
        guest_name: "Keluarga Besar Bpk. Rahmat",
        attendance: "Hadir",
        pax: 4,
        message: "Doa terbaik untuk kedua mempelai, semoga menjadi keluarga sakinah mawaddah warahmah.",
      },
    ],
  };
}

/**
 * Pembacaan SSR undangan publik (di-memoize per request via React cache).
 * Mengembalikan null apabila status === 'draft' sehingga halaman wajib memanggil notFound() (HTTP 404).
 */
export const getPublicInvitationBySlug = cache(
  async (
    rawSlug: string,
  ): Promise<{
    invitation: PublicInvitationPayload | null;
    initialRsvps: ThemeRsvpEntry[];
  }> => {
    const normalizedSlug = rawSlug.trim().toLowerCase();
    if (!normalizedSlug) {
      return { invitation: null, initialRsvps: [] };
    }

    // Mode tanpa Supabase: semua draf (seperti 'wulan-brian') tetap dikembalikan null (HTTP 404).
    // Hanya undangan pameran resmi 'citra-dimas' yang aktif baik di next dev maupun next start.
    if (!isSupabaseConfigured()) {
      if (normalizedSlug === "citra-dimas") {
        return buildBuiltinCitraDimasShowcase();
      }
      return { invitation: null, initialRsvps: [] };
    }

    const supabase = createSupabaseAnonPublicClient();
    const { data: rpcRaw, error } = await supabase.rpc("get_public_invitation", {
      p_slug: normalizedSlug,
    });

    if (error || !isRecord(rpcRaw)) {
      if (normalizedSlug === "citra-dimas") {
        return buildBuiltinCitraDimasShowcase();
      }
      return { invitation: null, initialRsvps: [] };
    }

    if (rpcRaw.status === "expired") {
      return {
        invitation: {
          id: String(rpcRaw.id ?? ""),
          slug: String(rpcRaw.slug ?? normalizedSlug),
          status: "expired",
          expires_at: typeof rpcRaw.expires_at === "string" ? rpcRaw.expires_at : null,
          content_json: null,
        },
        initialRsvps: [],
      };
    }

    if (rpcRaw.status !== "active") {
      return { invitation: null, initialRsvps: [] };
    }

    const parsedContent = parseInvitationContent(rpcRaw.content_json);
    const invId = String(rpcRaw.id ?? "");

    const { data: rsvpRows } = await supabase
      .from("rsvps")
      .select("id, guest_name, attendance, pax, message, created_at")
      .eq("invitation_id", invId)
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(60);

    const mappedRsvps: ThemeRsvpEntry[] = (rsvpRows ?? []).map((row) => ({
      id: row.id,
      guest_name: row.guest_name,
      attendance: row.attendance,
      pax: row.pax,
      message: row.message,
      created_at: row.created_at,
    }));

    return {
      invitation: {
        id: invId,
        slug: String(rpcRaw.slug ?? normalizedSlug),
        theme_id: String(rpcRaw.theme_id ?? parsedContent.theme_id),
        tier: parseTier(rpcRaw.tier),
        status: "active",
        is_whitelabel: Boolean(rpcRaw.is_whitelabel),
        has_qr_checkin: Boolean(rpcRaw.has_qr_checkin),
        reseller_brand: parseResellerBrand(rpcRaw.reseller_brand),
        content_json: parsedContent,
        published_at: String(rpcRaw.published_at ?? new Date().toISOString()),
        expires_at: String(rpcRaw.expires_at ?? new Date().toISOString()),
      },
      initialRsvps: mappedRsvps,
    };
  },
);

/**
 * Pembacaan pratinjau bertoken 48 jam (/preview/[slug]?token=<uuid>).
 */
export const getPreviewInvitationByToken = cache(
  async (
    rawSlug: string,
    rawToken: string | undefined,
  ): Promise<PreviewInvitationPayload | null> => {
    const normalizedSlug = rawSlug.trim().toLowerCase();
    const tokenCheck = uuidParamSchema.safeParse(rawToken);
    if (!normalizedSlug || !tokenCheck.success) {
      return null;
    }

    if (!isSupabaseConfigured()) {
      if (tokenCheck.data === LOCAL_DEMO_PREVIEW_TOKEN) {
        const showcase = buildBuiltinCitraDimasShowcase();
        const content =
          showcase.invitation.status === "active"
            ? showcase.invitation.content_json
            : createDefaultInvitationContent();
        return {
          id: "00000000-0000-4000-8000-000000000000",
          slug: normalizedSlug,
          theme_id: content.theme_id,
          tier: "pro",
          status: "draft",
          preview_expires_at: new Date(Date.now() + 48 * 3_600_000).toISOString(),
          content_json: content,
        };
      }
      return null;
    }

    const supabase = createSupabaseAnonPublicClient();
    const { data: rpcRaw, error } = await supabase.rpc("get_preview_invitation", {
      p_slug: normalizedSlug,
      p_token: tokenCheck.data,
    });

    if (error || !isRecord(rpcRaw)) {
      return null;
    }

    const parsedContent = parseInvitationContent(rpcRaw.content_json);

    return {
      id: String(rpcRaw.id ?? ""),
      slug: String(rpcRaw.slug ?? normalizedSlug),
      theme_id: String(rpcRaw.theme_id ?? parsedContent.theme_id),
      tier: parseTier(rpcRaw.tier),
      status:
        rpcRaw.status === "active" || rpcRaw.status === "expired"
          ? rpcRaw.status
          : "draft",
      preview_expires_at: String(rpcRaw.preview_expires_at ?? new Date().toISOString()),
      content_json: parsedContent,
    };
  },
);
