"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createNewLocalInvitation } from "@/lib/studio/localStore";
import { makeDashT } from "@/lib/i18n/dashboard";

export function MulaiClient({
  mode,
  theme,
  suffix,
  brideNick,
  groomNick,
  heroDate,
  country,
}: {
  mode: "cloud" | "local";
  theme?: string;
  suffix: string;
  brideNick?: string;
  groomNick?: string;
  /** Tanggal acara dari halaman depan, YYYY-MM-DD. */
  heroDate?: string;
  country?: "id" | "my" | "uk" | "us" | "ae" | "sg";
}) {
  const router = useRouter();
  const t = makeDashT(country);
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const themeQs = suffix;
    if (mode === "local") {
      const created = createNewLocalInvitation({ brideNick, groomNick, themeId: theme, heroDate, country });
      router.replace(`/builder/${encodeURIComponent(created.id)}${themeQs}`);
      return;
    }
    void (async () => {
      try {
        const res = await fetch("/api/invitations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bride_nick: brideNick || "Wulan",
            groom_nick: groomNick || "Brian",
            ...(theme ? { theme_id: theme } : {}),
            ...(heroDate ? { hero_date: heroDate } : {}),
            ...(country ? { country } : {}),
          }),
        });
        const json = (await res.json().catch(() => ({}))) as { invitation?: { id: string } };
        if (!res.ok || !json.invitation) {
          setFailed(true);
          return;
        }
        router.replace(`/builder/${encodeURIComponent(json.invitation.id)}${themeQs}`);
      } catch {
        setFailed(true);
      }
    })();
  }, [mode, theme, suffix, router, brideNick, groomNick, heroDate, country]);

  return (
    <main className="vowli-ui flex-1 min-h-[70vh] grid place-items-center px-4 bg-vowli-canvas text-vowli-ink">
      <div className="text-center space-y-3 max-w-sm">
        {failed ? (
          <>
            <p className="text-sm font-semibold">{t("Draf undangan belum bisa dibuat.")}</p>
            <p className="text-xs text-vowli-muted">{t("Periksa koneksi lalu coba lagi, atau buka dashboard.")}</p>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-11 px-4 rounded-control bg-vowli-ink text-white text-sm font-semibold cursor-pointer"
              >
                {t("Coba lagi")}
              </button>
              <Link href="/dashboard" className="min-h-11 px-4 inline-flex items-center rounded-control border border-vowli-line text-sm font-semibold">
                {t("Dashboard")}
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto h-9 w-9 rounded-full border-2 border-vowli-line border-t-vowli-gold animate-spin" aria-hidden />
            <p role="status" className="text-sm font-semibold">{t("Menyiapkan undangan Anda…")}</p>
          </>
        )}
      </div>
    </main>
  );
}
