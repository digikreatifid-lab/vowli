"use client";

import {
  compressImageToWebP,
  validateMp3File,
} from "@/lib/media/compress";

export type InvitationImageSlot =
  | "cover"
  | "quote"
  | "bride"
  | "groom"
  | "love_story"
  | "gallery"
  | "qris"
  | "closing";

export interface UploadedMediaAsset {
  url: string;
  byteSize: number;
}

interface PresignApiResponse {
  uploadUrl: string;
  publicUrl: string;
  requiredHeaders?: Record<string, string>;
  error?: { code?: string; message?: string };
}

/**
 * Kompresi gambar ke WebP (< 300 KB) di browser lalu unggah langsung ke Cloudflare R2
 * lewat Presigned PUT (atau URL Blob lokal saat mode Studio Lokal).
 */
export async function uploadInvitationPhotoClient(params: {
  file: File;
  invitationId: string;
  slot: InvitationImageSlot;
  cloudUploadEnabled: boolean;
  pendingGalleryCount?: number;
}): Promise<UploadedMediaAsset> {
  const compressed = await compressImageToWebP(params.file);

  if (!params.cloudUploadEnabled) {
    const localBlobUrl = URL.createObjectURL(compressed.blob);
    return {
      url: localBlobUrl,
      byteSize: compressed.byteSize,
    };
  }

  const presignRes = await fetch("/api/upload/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: "invitation_image",
      invitation_id: params.invitationId,
      slot: params.slot,
      content_type: compressed.contentType,
      byte_size: compressed.byteSize,
      pending_gallery_count: params.pendingGalleryCount ?? 0,
    }),
  });

  const presignJson = (await presignRes.json().catch(() => ({}))) as PresignApiResponse;
  if (!presignRes.ok || !presignJson.uploadUrl || !presignJson.publicUrl) {
    throw new Error(presignJson.error?.message ?? "Gagal memperoleh izin unggah R2.");
  }

  const putRes = await fetch(presignJson.uploadUrl, {
    method: "PUT",
    headers: presignJson.requiredHeaders ?? {
      "Content-Type": compressed.contentType,
    },
    body: compressed.blob,
  });

  if (!putRes.ok) {
    throw new Error("Unggah foto ke Cloudflare R2 gagal. Periksa aturan CORS bucket.");
  }

  return {
    url: presignJson.publicUrl,
    byteSize: compressed.byteSize,
  };
}

/**
 * Validasi batas keras 5 MB audio MP3 lalu unggah langsung ke Cloudflare R2.
 */
export async function uploadInvitationMp3Client(params: {
  file: File;
  invitationId: string;
  cloudUploadEnabled: boolean;
}): Promise<UploadedMediaAsset> {
  const check = validateMp3File(params.file);
  if (!check.ok) {
    throw new Error(check.message);
  }

  if (!params.cloudUploadEnabled) {
    const localAudioUrl = URL.createObjectURL(params.file);
    return {
      url: localAudioUrl,
      byteSize: params.file.size,
    };
  }

  const presignRes = await fetch("/api/upload/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: "invitation_mp3",
      invitation_id: params.invitationId,
      content_type: "audio/mpeg",
      byte_size: params.file.size,
    }),
  });

  const presignJson = (await presignRes.json().catch(() => ({}))) as PresignApiResponse;
  if (!presignRes.ok || !presignJson.uploadUrl || !presignJson.publicUrl) {
    throw new Error(presignJson.error?.message ?? "Gagal memperoleh izin unggah audio R2.");
  }

  const putRes = await fetch(presignJson.uploadUrl, {
    method: "PUT",
    headers: presignJson.requiredHeaders ?? {
      "Content-Type": "audio/mpeg",
    },
    body: params.file,
  });

  if (!putRes.ok) {
    throw new Error("Unggah MP3 ke Cloudflare R2 gagal.");
  }

  return {
    url: presignJson.publicUrl,
    byteSize: params.file.size,
  };
}
