"use client";

import { useState } from "react";
import { GuestTicketPass } from "@/components/checkin/GuestTicketPass";
import { formatCoupleNickTitle } from "@/lib/format";
import { createGuestI18n, type GuestLang } from "@/lib/i18n/guest";
import { GuestLangProvider } from "@/lib/i18n/GuestLangProvider";
import { getThemeDefinition } from "@/themes/registry";
import type {
  ThemeFooterBrand,
  ThemeRsvpEntry,
  ThemeRsvpSubmitInput,
} from "@/themes/types";
import type { InvitationContentJSON } from "@/types/invitation";

interface PublicInvitationClientProps {
  lang?: GuestLang;
  slug: string;
  themeId: string;
  content: InvitationContentJSON;
  guestName: string;
  rsvpEnabled: boolean;
  hasQrCheckin?: boolean;
  guestQrToken?: string | null;
  initialRsvps: ThemeRsvpEntry[];
  footerBrand: ThemeFooterBrand;
}

const DESKTOP_STAGE_STYLES: Readonly<
  Record<string, { shellBg: string; border: string; gradient: string }>
> = {
  "moon-navy": {
    shellBg: "#0D0F26",
    border: "rgba(215, 187, 131, 0.25)",
    gradient:
      "linear-gradient(180deg, rgba(13,15,38,0.18) 0%, rgba(13,15,38,0.45) 55%, rgba(13,15,38,0.92) 100%)",
  },
  "midnight-emerald": {
    shellBg: "#031311",
    border: "rgba(215, 187, 131, 0.28)",
    gradient:
      "linear-gradient(180deg, rgba(3,19,17,0.18) 0%, rgba(6,59,55,0.45) 55%, rgba(3,19,17,0.94) 100%)",
  },
  seraphine: {
    shellBg: "#EAEFF9",
    border: "rgba(75, 88, 122, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(45,55,83,0.08) 0%, rgba(45,55,83,0.42) 56%, rgba(36,44,68,0.88) 100%)",
  },
  "jardin-ivoire": {
    shellBg: "#F4EDE2",
    border: "rgba(94, 77, 59, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(63,51,38,0) 0%, rgba(63,51,38,0.4) 56%, rgba(63,51,38,0.86) 100%)",
  },
  "serenade-lotus": {
    shellBg: "#EFE8F3",
    border: "rgba(46, 111, 126, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(30,58,66,0) 0%, rgba(30,58,66,0.4) 56%, rgba(30,58,66,0.88) 100%)",
  },
  "sylvan-mist": {
    shellBg: "#E8EFE9",
    border: "rgba(36, 79, 68, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(19,36,31,0) 0%, rgba(19,36,31,0.4) 56%, rgba(19,36,31,0.88) 100%)",
  },
  "lumiere-royale": {
    shellBg: "#F2EAE0",
    border: "rgba(90, 65, 48, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(42,31,26,0) 0%, rgba(42,31,26,0.4) 56%, rgba(42,31,26,0.88) 100%)",
  },
  "celestia-frost": {
    shellBg: "#E9EEF7",
    border: "rgba(52, 73, 110, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(26,35,54,0) 0%, rgba(26,35,54,0.4) 56%, rgba(26,35,54,0.88) 100%)",
  },
  "amethyst-dusk": {
    shellBg: "#EDE4F5",
    border: "rgba(62, 42, 92, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(30,20,48,0) 0%, rgba(30,20,48,0.4) 56%, rgba(30,20,48,0.88) 100%)",
  },
  "nocturne-royal": {
    shellBg: "#0F172E",
    border: "rgba(232, 193, 112, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(7,11,24,0) 0%, rgba(7,11,24,0.45) 56%, rgba(7,11,24,0.9) 100%)",
  },
  "borealis-vow": {
    shellBg: "#0B132B",
    border: "rgba(82, 224, 181, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(5,10,26,0) 0%, rgba(5,10,26,0.45) 56%, rgba(5,10,26,0.9) 100%)",
  },
  "blue-moon": {
    shellBg: "#071436",
    border: "rgba(124, 230, 255, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(3,10,30,0) 0%, rgba(3,10,30,0.45) 56%, rgba(3,10,30,0.9) 100%)",
  },
  "terra-relief": {
    shellBg: "#EBE3D6",
    border: "rgba(74, 61, 48, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(42,34,26,0) 0%, rgba(42,34,26,0.4) 56%, rgba(42,34,26,0.88) 100%)",
  },
  "autumn-mist": {
    shellBg: "#EDE4D4",
    border: "rgba(74, 88, 89, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(43,37,34,0) 0%, rgba(43,37,34,0.4) 56%, rgba(43,37,34,0.88) 100%)",
  },
  "zen-harmony": {
    shellBg: "#EEE8EE",
    border: "rgba(90, 80, 102, 0.22)",
    gradient:
      "linear-gradient(180deg, rgba(51,44,56,0) 0%, rgba(51,44,56,0.4) 56%, rgba(51,44,56,0.88) 100%)",
  },
  "keraton-kencana": {
    shellBg: "#EFE5D2",
    border: "rgba(66, 43, 31, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(44,29,21,0) 0%, rgba(44,29,21,0.4) 56%, rgba(44,29,21,0.88) 100%)",
  },
  "gigi-balang": {
    shellBg: "#F1EBD9",
    border: "rgba(29, 94, 70, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(30,43,36,0) 0%, rgba(30,43,36,0.4) 56%, rgba(30,43,36,0.88) 100%)",
  },
  "bundo-suntiang": {
    shellBg: "#F2E8D8",
    border: "rgba(126, 25, 34, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(43,22,24,0) 0%, rgba(43,22,24,0.4) 56%, rgba(43,22,24,0.88) 100%)",
  },
  "ulos-toba": {
    shellBg: "#F0E9DA",
    border: "rgba(139, 35, 35, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(36,29,27,0) 0%, rgba(36,29,27,0.4) 56%, rgba(36,29,27,0.88) 100%)",
  },
  "puri-kamboja": {
    shellBg: "#F2E8D6",
    border: "rgba(142, 52, 38, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(46,34,27,0) 0%, rgba(46,34,27,0.4) 56%, rgba(46,34,27,0.88) 100%)",
  },
  "siger-parahyangan": {
    shellBg: "#EEF1ED",
    border: "rgba(79, 107, 96, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(40,51,46,0) 0%, rgba(40,51,46,0.4) 56%, rgba(40,51,46,0.88) 100%)",
  },
  "songket-sriwijaya": {
    shellBg: "#F4EADB",
    border: "rgba(140, 29, 58, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(44,20,30,0) 0%, rgba(44,20,30,0.4) 56%, rgba(44,20,30,0.88) 100%)",
  },
  "balla-kencana": {
    shellBg: "#F1EBDD",
    border: "rgba(22, 90, 104, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(27,42,48,0) 0%, rgba(27,42,48,0.4) 56%, rgba(27,42,48,0.88) 100%)",
  },
  "pinto-aceh": {
    shellBg: "#F1EBDD",
    border: "rgba(27, 94, 75, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(26,29,32,0) 0%, rgba(26,29,32,0.4) 56%, rgba(26,29,32,0.88) 100%)",
  },
  "siger-tapis": {
    shellBg: "#F2E8D6",
    border: "rgba(142, 62, 36, 0.24)",
    gradient:
      "linear-gradient(180deg, rgba(38,24,17,0) 0%, rgba(38,24,17,0.4) 56%, rgba(38,24,17,0.88) 100%)",
  },  "monochrome-atelier": {
    shellBg: "#E9E5DF",
    border: "rgba(38,36,34,0.22)",
    gradient:
      "linear-gradient(180deg, rgba(38,36,34,0) 0%, rgba(38,36,34,0.4) 56%, rgba(38,36,34,0.88) 100%)",
  },
  "sable-and-sand": {
    shellBg: "#EDE3D4",
    border: "rgba(74,66,58,0.24)",
    gradient:
      "linear-gradient(180deg, rgba(44,38,33,0) 0%, rgba(44,38,33,0.4) 56%, rgba(44,38,33,0.88) 100%)",
  },
  "sage-and-shadow": {
    shellBg: "#E4E9E1",
    border: "rgba(58,64,58,0.22)",
    gradient:
      "linear-gradient(180deg, rgba(47,52,47,0) 0%, rgba(47,52,47,0.4) 56%, rgba(47,52,47,0.88) 100%)",
  },
  "slate-and-silver": {
    shellBg: "#E4E5E6",
    border: "rgba(52,54,56,0.24)",
    gradient:
      "linear-gradient(180deg, rgba(43,45,47,0) 0%, rgba(43,45,47,0.4) 56%, rgba(43,45,47,0.88) 100%)",
  },
  "mauve-noir": {
    shellBg: "#E6D3D0",
    border: "rgba(42,40,41,0.24)",
    gradient:
      "linear-gradient(180deg, rgba(42,40,41,0) 0%, rgba(42,40,41,0.4) 56%, rgba(42,40,41,0.88) 100%)",
  },
  "noir-and-petal": {
    shellBg: "#1E1E1E",
    border: "rgba(232,207,194,0.25)",
    gradient:
      "linear-gradient(180deg, rgba(30,30,30,0) 0%, rgba(30,30,30,0.4) 56%, rgba(30,30,30,0.88) 100%)",
  },
};

export function PublicInvitationClient({
  slug,
  themeId,
  content,
  guestName,
  rsvpEnabled,
  hasQrCheckin = false,
  guestQrToken = null,
  initialRsvps,
  footerBrand,
  lang = "id",
}: PublicInvitationClientProps) {
  const gi = createGuestI18n(lang, content.meta.country);
  const [rsvps, setRsvps] = useState<ThemeRsvpEntry[]>(initialRsvps);
  const themeDef = getThemeDefinition(themeId);
  const ThemeComponent = themeDef.Component;
  const coupleTitle = formatCoupleNickTitle(content.couple, content.couple_order);

  const stageStyle = DESKTOP_STAGE_STYLES[themeDef.id] ?? {
    shellBg: "#1D1617",
    border: "rgba(255, 255, 255, 0.14)",
    gradient:
      "linear-gradient(180deg, rgba(28,20,21,0.14) 0%, rgba(28,20,21,0.42) 55%, rgba(28,20,21,0.9) 100%)",
  };

  async function handleSubmitRsvp(input: ThemeRsvpSubmitInput): Promise<{ voice_saved?: boolean }> {
    const res = await fetch(`/api/rsvp/${encodeURIComponent(slug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const json = (await res.json().catch(() => ({}))) as {
      rsvp?: ThemeRsvpEntry;
      voice_saved?: boolean;
      error?: { message?: string };
    };

    if (!res.ok || !json.rsvp) {
      throw new Error(json.error?.message ?? "Gagal mengirim konfirmasi kehadiran.");
    }

    setRsvps((prev) => [json.rsvp!, ...prev]);
    return { voice_saved: json.voice_saved };
  }

  return (
    <GuestLangProvider lang={lang} country={content.meta.country}>
    <main
      dir="ltr"
      className="min-h-screen flex justify-center lg:justify-between"
      style={{ backgroundColor: stageStyle.shellBg }}
    >
      {hasQrCheckin && guestQrToken && (
        <GuestTicketPass
          guestName={guestName}
          coupleTitle={coupleTitle}
          qrToken={guestQrToken}
        />
      )}

      {/* Panggung Editorial Kiri 70% khusus Layar Desktop */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex flex-1 sticky top-0 h-screen overflow-hidden items-end p-14 border-r"
        style={{
          backgroundColor: themeDef.palettePreview.bg,
          borderColor: stageStyle.border,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={
            themeDef.desktopPanel?.image ||
            content.cover.photo_url ||
            "/images/demo/hero-couple.webp"
          }
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ background: themeDef.desktopPanel?.overlay ?? stageStyle.gradient }}
        />

        <div className="relative z-10 max-w-lg space-y-2.5 text-[#FFFDF9]">
          <div
            className="font-script text-3xl"
            style={{ color: themeDef.desktopPanel?.accent ?? "#F2DFB6" }}
          >
            {gi.t("The Wedding of")}
          </div>
          <div className="font-editorial text-6xl font-semibold tracking-wide leading-none">
            {coupleTitle}
          </div>
          <div className="text-xs tracking-[0.22em] uppercase text-white/85 pt-1">
            {gi.fmtDate(content.hero_date)}
          </div>
          <div className="pt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/14 backdrop-blur-md border border-white/25 text-xs">
            <span className="opacity-85">{gi.t("Kepada Yth.")}</span>
            <strong>{guestName}</strong>
          </div>
        </div>
      </aside>

      {/* Kolom Undangan Mobile-First (420px–430px) */}
      <div
        dir={gi.dir}
        className="w-full max-w-[426px] min-h-screen shadow-[0_0_70px_rgba(0,0,0,0.38)]"
        style={{ backgroundColor: themeDef.palettePreview.bg }}
      >
        <ThemeComponent
          content={content}
          guestName={guestName}
          mode="public"
          rsvpEnabled={rsvpEnabled}
          rsvps={rsvps}
          footerBrand={footerBrand}
          onSubmitRsvp={handleSubmitRsvp}
        />
      </div>
    </main>
    </GuestLangProvider>
  );
}
