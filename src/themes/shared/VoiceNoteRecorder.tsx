"use client";

import { useEffect, useRef, useState } from "react";
import { useGuest } from "@/lib/i18n/GuestLangProvider";
import {
  VOICE_MAX_BYTES,
  VOICE_MAX_SECONDS,
  type VoiceMime,
  type VoicePayload,
} from "@/lib/rsvp/voice";

export interface RecordedVoice {
  blob: Blob;
  mime: VoiceMime;
  seconds: number;
  previewUrl: string;
}

function pickMime(): { mime: VoiceMime; recorderType: string } | null {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") return null;
  const candidates: Array<{ mime: VoiceMime; recorderType: string }> = [
    { mime: "audio/webm", recorderType: "audio/webm;codecs=opus" },
    { mime: "audio/webm", recorderType: "audio/webm" },
    { mime: "audio/mp4", recorderType: "audio/mp4" },
    { mime: "audio/ogg", recorderType: "audio/ogg;codecs=opus" },
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c.recorderType)) ?? null;
}

/** Ubah rekaman menjadi isi JSON (base64) untuk dikirim bersama ucapan. */
export async function voiceToPayload(voice: RecordedVoice): Promise<VoicePayload> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read_failed"));
    reader.readAsDataURL(voice.blob);
  });
  return { mime: voice.mime, data: dataUrl.slice(dataUrl.indexOf(",") + 1), seconds: voice.seconds };
}

/**
 * Perekam voice note untuk tamu (maks. 30 detik). Rekaman hanya dikirim bila tamu menekan
 * tombol kirim ucapan; tamu bisa mendengar dan menghapus dulu.
 */
export function VoiceNoteRecorder({
  value,
  onChange,
  borderColor,
  disabled,
}: {
  value: RecordedVoice | null;
  onChange: (v: RecordedVoice | null) => void;
  borderColor?: string;
  disabled?: boolean;
}) {
  const { t } = useGuest();
  const [supported, setSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);

  useEffect(() => {
    setSupported(Boolean(navigator.mediaDevices?.getUserMedia) && pickMime() !== null);
  }, []);

  function cleanupStream() {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }

  useEffect(() => () => {
    cancelledRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
    cleanupStream();
  }, []);

  useEffect(() => {
    const url = value?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [value?.previewUrl]);

  async function start() {
    setError(null);
    const picked = pickMime();
    if (!picked) {
      setError(t("Browser ini belum mendukung perekaman suara."));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      cancelledRef.current = false;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: picked.recorderType, audioBitsPerSecond: 32_000 });
      recorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const seconds = Math.min(VOICE_MAX_SECONDS, Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)));
        cleanupStream();
        setRecording(false);
        if (cancelledRef.current) return;
        const blob = new Blob(chunksRef.current, { type: picked.mime });
        if (blob.size > VOICE_MAX_BYTES) {
          setError(t("Rekaman terlalu besar, coba rekam lebih singkat."));
          return;
        }
        if (blob.size < 500) {
          setError(t("Rekaman kosong, coba lagi."));
          return;
        }
        onChange({ blob, mime: picked.mime, seconds, previewUrl: URL.createObjectURL(blob) });
      };
      startedAtRef.current = Date.now();
      setElapsed(0);
      setRecording(true);
      recorder.start(1000);
      timerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsed(sec);
        if (sec >= VOICE_MAX_SECONDS && recorder.state !== "inactive") recorder.stop();
      }, 250);
    } catch {
      cleanupStream();
      setRecording(false);
      setError(t("Mikrofon tidak bisa diakses. Izinkan akses mikrofon di browser Anda."));
    }
  }

  function stop() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
  }

  if (!supported) return null;

  const btn = "rounded-full border px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50 bg-white text-slate-900";

  return (
    <div className="rounded-xl border px-3 py-2.5 text-left space-y-2 bg-white/70" style={{ borderColor }}>
      <div className="text-[11px] font-semibold text-slate-700">
        {t("Voice note (opsional, maks. 30 detik)")}
      </div>
      {value ? (
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio src={value.previewUrl} controls className="h-9 flex-1 min-w-0" />
          <button type="button" onClick={() => onChange(null)} disabled={disabled} className={btn} style={{ borderColor }}>
            {t("Hapus rekaman")}
          </button>
        </div>
      ) : recording ? (
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold text-rose-700" aria-live="polite">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
            {elapsed}s / {VOICE_MAX_SECONDS}s
          </span>
          <button type="button" onClick={stop} className={btn} style={{ borderColor }}>
            {t("Berhenti")}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => void start()} disabled={disabled} className={btn} style={{ borderColor }}>
          🎙 {t("Rekam voice note")}
        </button>
      )}
      {error && <p className="text-[11px] text-rose-700">{error}</p>}
    </div>
  );
}
