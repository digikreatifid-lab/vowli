"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { InvitationBgm } from "@/types/invitation";

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  unMute?: () => void;
  setVolume?: (volume: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      width?: string | number;
      height?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    );

    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YouTube IFrame API tidak tersedia."));
      }
    };

    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => reject(new Error("Gagal memuat YouTube IFrame API."));
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export interface UseBgmPlayerResult {
  ytMountRef: React.RefObject<HTMLDivElement | null>;
  isPlaying: boolean;
  startFromUserGesture: () => void;
  togglePlayPause: () => void;
}

/**
 * Hook pemutar BGM 3 sumber (Preset MP3, Custom MP3 R2, dan YouTube IFrame API 1px x 1px).
 * Mematuhi kebijakan autoplay iOS Safari & Chrome Android:
 * - Kontainer YouTube berukuran 1px x 1px dengan opacity: 0; pointer-events: none (BUKAN display: none).
 * - Pemanggilan playVideo() / audio.play() dieksekusi tepat di dalam click handler "Buka Undangan".
 */
export function useBgmPlayer(bgm: InvitationBgm, active = true): UseBgmPlayerResult {
  const ytMountRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const pendingGesturePlayRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);

  // Siapkan elemen HTMLAudioElement untuk sumber preset / mp3
  useEffect(() => {
    if (!active || !bgm.enabled || bgm.source === "youtube") {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
      return;
    }

    // Lagu bawaan (preset) sudah tidak dipakai: musik kini lewat link YouTube.
    // MP3 lama yang sudah terunggah tetap diputar agar undangan lama tidak bisu.
    const src = bgm.source === "mp3" ? bgm.custom_mp3_url : null;

    if (!src) return;

    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = "none";
    audio.volume = 0.75;
    audioRef.current = audio;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, [active, bgm.custom_mp3_url, bgm.enabled, bgm.preset, bgm.source]);

  // Siapkan YouTube IFrame Player API 1px x 1px saat sumber === "youtube"
  useEffect(() => {
    if (!active || !bgm.enabled || bgm.source !== "youtube" || !bgm.youtube_id) {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Abaikan error saat unmount iframe
        }
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      }
      return;
    }

    let cancelled = false;
    const videoId = bgm.youtube_id;
    const startSec = Math.max(0, bgm.start_seconds || 0);

    void loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytMountRef.current) return;

        ytMountRef.current.innerHTML = "";
        const targetDiv = document.createElement("div");
        ytMountRef.current.appendChild(targetDiv);

        const player = new YT.Player(targetDiv, {
          width: 160,
          height: 90,
          videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: startSec,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              ytReadyRef.current = true;
              ev.target.setVolume?.(80);
              if (pendingGesturePlayRef.current) {
                pendingGesturePlayRef.current = false;
                ev.target.seekTo(startSec, true);
                ev.target.unMute?.();
                ev.target.playVideo();
                setIsPlaying(true);
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              // Loop kembali ke detik mulai saat lagu selesai (ENDED === 0)
              if (ev.data === 0) {
                ev.target.seekTo(startSec, true);
                ev.target.playVideo();
              } else if (ev.data === 1) {
                setIsPlaying(true);
              } else if (ev.data === 2) {
                setIsPlaying(false);
              }
            },
          },
        });

        ytPlayerRef.current = player;
      })
      .catch(() => {
        // Gagal memuat script eksternal YouTube (mis. jaringan diblokir)
      });

    return () => {
      cancelled = true;
      ytReadyRef.current = false;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Abaikan
        }
        ytPlayerRef.current = null;
      }
    };
  }, [active, bgm.enabled, bgm.source, bgm.start_seconds, bgm.youtube_id]);

  // Jeda otomatis ketika tab latar belakang disembunyikan di ponsel
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        audioRef.current?.pause();
        try {
          ytPlayerRef.current?.pauseVideo();
        } catch {
          // Abaikan
        }
        setIsPlaying(false);
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  // WAJIB dipanggil sinkron tepat di dalam click handler tombol "Buka Undangan"
  const startFromUserGesture = useCallback(() => {
    if (!active || !bgm.enabled) return;

    if (bgm.source === "youtube") {
      const startSec = Math.max(0, bgm.start_seconds || 0);
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.seekTo(startSec, true);
          ytPlayerRef.current.unMute?.();
          ytPlayerRef.current.playVideo();
          setIsPlaying(true);
        } catch {
          pendingGesturePlayRef.current = true;
        }
      } else {
        pendingGesturePlayRef.current = true;
      }
      return;
    }

    if (audioRef.current) {
      void audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [active, bgm.enabled, bgm.source, bgm.start_seconds]);

  const togglePlayPause = useCallback(() => {
    if (!active || !bgm.enabled) return;

    if (bgm.source === "youtube") {
      if (!ytPlayerRef.current || !ytReadyRef.current) return;
      if (isPlaying) {
        ytPlayerRef.current.pauseVideo();
        setIsPlaying(false);
      } else {
        ytPlayerRef.current.unMute?.();
        ytPlayerRef.current.playVideo();
        setIsPlaying(true);
      }
      return;
    }

    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      void audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [active, bgm.enabled, bgm.source, isPlaying]);

  return {
    ytMountRef,
    isPlaying,
    startFromUserGesture,
    togglePlayPause,
  };
}
