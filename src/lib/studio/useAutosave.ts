"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  loadLocalInvitations,
  saveLocalInvitations,
  writeDraftBackup,
} from "@/lib/studio/localStore";
import type { InvitationContentJSON } from "@/types/invitation";

export type AutosaveStatus = "idle" | "saving" | "saved" | "offline_backup" | "error";

interface UseAutosaveParams {
  invitationId: string;
  mode: "cloud" | "local";
  slug: string;
  themeId: string;
  content: InvitationContentJSON;
  enabled: boolean;
}

export function useInvitationAutosave({
  invitationId,
  mode,
  slug,
  themeId,
  content,
  enabled,
}: UseAutosaveParams) {
  const [saveStatus, setSaveStatus] = useState<AutosaveStatus>("saved");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const firstRenderRef = useRef(true);
  const latestPayloadRef = useRef({ slug, themeId, content });
  const pendingFlushRef = useRef(false);

  latestPayloadRef.current = { slug, themeId, content };

  const flushSave = useCallback(
    async (useKeepalive = false) => {
      if (!enabled) return;
      const snapshot = latestPayloadRef.current;

      if (mode === "local") {
        const list = loadLocalInvitations();
        const updatedList = list.map((item) =>
          item.id === invitationId
            ? {
                ...item,
                slug: snapshot.slug,
                theme_id: snapshot.themeId,
                content_json: snapshot.content,
                updated_at: new Date().toISOString(),
              }
            : item,
        );
        saveLocalInvitations(updatedList);
        pendingFlushRef.current = false;
        setErrorMessage(null);
        setSaveStatus("saved");
        return;
      }

      setSaveStatus("saving");
      try {
        const res = await fetch(`/api/invitations/${encodeURIComponent(invitationId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          keepalive: useKeepalive,
          body: JSON.stringify({
            slug: snapshot.slug,
            theme_id: snapshot.themeId,
            content_json: snapshot.content,
          }),
        });

        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          setErrorMessage(errJson?.error?.message ?? "Gagal menyimpan perubahan.");
          setSaveStatus("error");
          return;
        }

        pendingFlushRef.current = false;
        setErrorMessage(null);
        setSaveStatus("saved");
      } catch {
        setSaveStatus("offline_backup");
        setErrorMessage("Koneksi terputus — perubahan aman di cadangan lokal browser.");
      }
    },
    [enabled, invitationId, mode],
  );

  // Debounce 2 detik setiap perubahan konten + langsung tulis ke localStorage
  useEffect(() => {
    if (!enabled) return;
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }

    pendingFlushRef.current = true;
    setSaveStatus("saving");

    writeDraftBackup(invitationId, {
      slug,
      theme_id: themeId,
      content_json: content,
      saved_at: new Date().toISOString(),
    });

    const timer = window.setTimeout(() => {
      void flushSave(false);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [content, enabled, flushSave, invitationId, slug, themeId]);

  // Flush saat pengguna berpindah aplikasi di ponsel (visibilitychange -> hidden)
  useEffect(() => {
    if (!enabled) return;
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden" && pendingFlushRef.current) {
        void flushSave(true);
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [enabled, flushSave]);

  return {
    saveStatus,
    errorMessage,
    flushNow: () => flushSave(false),
  };
}
