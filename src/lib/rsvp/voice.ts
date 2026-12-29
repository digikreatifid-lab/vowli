import type { InvitationContentJSON } from "@/types/invitation";

/** Batas voice note tamu. Ukuran dibatasi juga supaya biaya penyimpanan R2 tetap kecil. */
export const VOICE_MAX_SECONDS = 30;
export const VOICE_MAX_BYTES = 450_000;

export const VOICE_MIME_TYPES = ["audio/webm", "audio/mp4", "audio/ogg"] as const;
export type VoiceMime = (typeof VOICE_MIME_TYPES)[number];

export interface VoicePayload {
  mime: VoiceMime;
  /** Isi rekaman dalam base64 (tanpa awalan data:). */
  data: string;
  seconds: number;
}

/** Voice note tamu aktif kecuali pemilik mematikannya di builder. */
export function voiceEnabled(content: InvitationContentJSON): boolean {
  return content.meta.rsvp_voice !== false;
}

export function voiceExtension(mime: VoiceMime): "webm" | "m4a" | "ogg" {
  return mime === "audio/webm" ? "webm" : mime === "audio/mp4" ? "m4a" : "ogg";
}

/** Cek tanda awal file supaya tamu tidak bisa mengunggah file lain yang menyamar sebagai audio. */
export function looksLikeAudio(mime: VoiceMime, bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  if (mime === "audio/webm") return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  if (mime === "audio/ogg") return bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53;
  // mp4/m4a: "ftyp" di byte 4-7
  return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}
