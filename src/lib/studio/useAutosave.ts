"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearDraftBackup,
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
        const body = JSON.stringify({
          slug: snapshot.slug,
          theme_id: snapshot.themeId,
          content_json: snapshot.content,
        });
        const res = await fetch(`/api/invitations/${encodeURIComponent(invitationId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          // Browser menolak keepalive untuk body > 64 KB; undangan besar tetap dikirim biasa.
          keepalive: useKeepalive && body.length < 60_000,
          body,
        });

        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          setErrorMessage(errJson?.error?.message ?? "Gagal menyimpan perubahan.");
          setSaveStatus("error");
          return;
        }

        // Simpan berhasil: cadangan lokal tidak diperlukan lagi, KECUALI pengguna
        // sudah mengetik perubahan baru selama proses simpan berlangsung.
        const latest = latestPayloadRef.current;
        const noNewerEdits =
          latest.content === snapshot.content &&
          latest.slug === snapshot.slug &&
          latest.themeId === snapshot.themeId;
        if (noNewerEdits) {
          pendingFlushRef.current = false;
          clearDraftBackup(invitationId);
        }
        setErrorMessage(null);
        setSaveStatus(noNewerEdits ? "saved" : "saving");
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

  // Pindah halaman di dalam aplikasi (mis. ke Dashboard) sebelum jeda 2 detik
  // selesai: simpan dulu agar perubahan terakhir tidak hanya tertinggal di cadangan lokal.
  const flushSaveRef = useRef(flushSave);
  flushSaveRef.current = flushSave;
  useEffect(() => {
    return () => {
      if (pendingFlushRef.current) void flushSaveRef.current(false);
    };
  }, []);

  return {
    saveStatus,
    errorMessage,
    flushNow: () => flushSave(false),
  };
}
