"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseToDemo, type DemoSection, type DemoState, type FromDemo } from "@/components/landing/home/demoProtocol";
import { GuestLangProvider } from "@/lib/i18n/GuestLangProvider";
import { getThemeDefinition } from "@/themes/registry";
import type { ThemeRsvpEntry, ThemeRsvpSubmitInput } from "@/themes/types";
import type { InvitationContentJSON } from "@/types/invitation";
import "@/components/landing/home/demo.css";

function tellParent(message: FromDemo) {
  if (window.parent !== window) window.parent.postMessage(message, window.location.origin);
}

function scrollInside(target: Element, behavior: ScrollBehavior = "auto") {
  window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY, behavior });
}

/** Tunggu dua frame agar tata letak tema baru sudah tergambar. */
function afterPaint(run: () => void) {
  requestAnimationFrame(() => requestAnimationFrame(run));
}

function preload(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = done;
    img.onerror = done;
    img.src = src;
    window.setTimeout(done, 2500);
  });
}

function applyState(base: InvitationContentJSON, s: DemoState): InvitationContentJSON {
  const bride = s.bride.trim() || base.couple.bride.nick;
  const groom = s.groom.trim() || base.couple.groom.nick;
  const customNames = bride !== base.couple.bride.nick || groom !== base.couple.groom.nick;
  const photos = base.gallery.photos;
  return {
    ...base,
    theme_id: s.themeId,
    hero_date: s.date,
    // Voice note butuh izin mikrofon, tidak dipakai di demo.
    meta: { ...base.meta, rsvp_voice: false },
    bgm: { ...base.bgm, enabled: base.bgm.enabled && s.sound },
    couple: customNames
      ? {
          bride: { ...base.couple.bride, nick: bride, full: bride, ig: "" },
          groom: { ...base.couple.groom, nick: groom, full: groom, ig: "" },
        }
      : base.couple,
    events: base.events.map((ev) => ({ ...ev, date: s.date })),
    ...(s.photoUrl
      ? {
          cover: { ...base.cover, photo_url: s.photoUrl },
          closing: { ...base.closing, photo_url: s.photoUrl },
          gallery: { ...base.gallery, photos: [s.photoUrl, ...photos.slice(1)] },
        }
      : {}),
  };
}

export function DemoStageClient({
  content,
  rsvps,
}: {
  content: InvitationContentJSON;
  rsvps: ThemeRsvpEntry[];
}) {
  const [state, setState] = useState<DemoState | null>(null);
  /** true = undangan langsung tampil terbuka (setelah ganti tema atau lompat ke seksi). */
  const [forcedOpen, setForcedOpen] = useState(false);
  const [run, setRun] = useState(0);
  const [messages, setMessages] = useState(rsvps);
  const openedRef = useRef(false);
  const themeRef = useRef<string | null>(null);
  const lastSection = useRef<DemoSection>("hero");
  const latest = useRef(0);

  const jump = useCallback((section: DemoSection, behavior: ScrollBehavior) => {
    lastSection.current = section;
    if (section === "hero" || section === "cover") {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    const target = document.querySelector(`[data-inv-sec="${section}"]`);
    if (target) scrollInside(target, behavior);
  }, []);

  const go = useCallback(
    (section: DemoSection) => {
      if (section === "cover") {
        if (openedRef.current) {
          openedRef.current = false;
          setForcedOpen(false);
          setRun((n) => n + 1);
        }
        window.scrollTo({ top: 0 });
        lastSection.current = "hero";
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (openedRef.current) {
        jump(section, reduce ? "auto" : "smooth");
        return;
      }
      openedRef.current = true;
      setForcedOpen(true);
      afterPaint(() => jump(section, "auto"));
    },
    [jump],
  );

  useEffect(() => {
    function onMessage(ev: MessageEvent<unknown>) {
      if (ev.origin !== window.location.origin) return;
      const msg = parseToDemo(ev.data);
      if (!msg) return;
      if (msg.type === "go") {
        go(msg.section);
        return;
      }
      if (msg.type === "open") {
        if (openedRef.current) return;
        const button = document.querySelector<HTMLButtonElement>('button[data-vm="7"]');
        if (button) button.click();
        else go("hero");
        return;
      }
      const next = msg.state;
      if (themeRef.current === next.themeId) {
        setState(next);
        return;
      }
      // Tema baru: tunggu gambarnya siap supaya tidak berkedip, lalu kembali ke bagian yang sama.
      const ticket = ++latest.current;
      const theme = getThemeDefinition(next.themeId);
      void preload(openedRef.current ? `/themes/${theme.id}/scene.webp` : `/themes/${theme.id}/cover.webp`).then(() => {
        if (ticket !== latest.current) return;
        themeRef.current = next.themeId;
        setForcedOpen(openedRef.current);
        setState(next);
        afterPaint(() => {
          if (openedRef.current) jump(lastSection.current, "auto");
          tellParent({ from: "vowli-demo", type: "shown", themeId: next.themeId });
        });
      });
    }
    function onKey(ev: KeyboardEvent) {
      if (ev.key === "Escape") tellParent({ from: "vowli-demo", type: "escape" });
    }
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    if (window.parent === window) {
      // Dibuka langsung, bukan di dalam halaman depan.
      const theme = getThemeDefinition(new URLSearchParams(window.location.search).get("theme") ?? "");
      themeRef.current = theme.id;
      setState({
        themeId: theme.id,
        bride: content.couple.bride.nick,
        groom: content.couple.groom.nick,
        date: content.hero_date,
        guest: "Tamu Undangan",
        photoUrl: null,
        sound: true,
      });
    } else {
      tellParent({ from: "vowli-demo", type: "ready" });
    }
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("keydown", onKey);
    };
  }, [content, go, jump]);

  // scrollIntoView di dalam iframe ikut menggulir halaman depan yang memuatnya. Menu di dalam
  // undangan memakainya, jadi di sini diarahkan ke gulir milik iframe saja.
  useEffect(() => {
    if (window.parent === window) return;
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function scrollIntoViewInside(arg) {
      scrollInside(this, typeof arg === "object" ? arg.behavior : "auto");
    };
    return () => {
      Element.prototype.scrollIntoView = original;
    };
  }, []);

  const shownContent = useMemo(() => (state ? applyState(content, state) : null), [content, state]);
  if (!state || !shownContent) return <main className="vowli-demo min-h-screen" />;

  const theme = getThemeDefinition(state.themeId);
  const Theme = theme.Component;

  // Ucapan dari pengunjung hanya muncul di layar ini, tidak dikirim ke server.
  function addLocalRsvp(input: ThemeRsvpSubmitInput) {
    setMessages((prev) => [
      {
        id: `demo-${prev.length + 1}`,
        guest_name: input.guest_name || "Tamu",
        attendance: input.attendance,
        pax: input.pax,
        message: input.message,
      },
      ...prev,
    ]);
  }

  return (
    <GuestLangProvider lang="id">
      <main className="vowli-demo min-h-screen" style={{ backgroundColor: theme.palettePreview.bg }}>
        <Theme
          key={`${theme.id}-${run}`}
          content={shownContent}
          guestName={state.guest.trim() || "Tamu Undangan"}
          mode="public"
          rsvpEnabled
          rsvps={messages}
          footerBrand={{ kind: "none" }}
          forceOpenCover={forcedOpen ? true : undefined}
          onCoverOpen={() => {
            openedRef.current = true;
            lastSection.current = "hero";
            tellParent({ from: "vowli-demo", type: "opened" });
          }}
          onSubmitRsvp={addLocalRsvp}
        />
      </main>
    </GuestLangProvider>
  );
}
