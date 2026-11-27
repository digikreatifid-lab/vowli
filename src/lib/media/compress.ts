import { MEDIA_LIMITS } from "@/lib/constants";

export interface CompressedImageResult {
  blob: Blob;
  byteSize: number;
  width: number;
  height: number;
  contentType: "image/webp" | "image/jpeg";
}

export type MediaValidationResult =
  | { ok: true }
  | { ok: false; code: "GALLERY_LIMIT_EXCEEDED" | "MP3_TOO_LARGE" | "INVALID_AUDIO_TYPE" | "IMAGE_TOO_LARGE"; message: string };

/**
 * Validasi batas keras 15 foto galeri sebelum kompresi atau permintaan presigned URL.
 */
export function validateGalleryCapacity(params: {
  existingCount: number;
  incomingCount: number;
}): MediaValidationResult {
  if (params.existingCount + params.incomingCount > MEDIA_LIMITS.MAX_GALLERY_PHOTOS) {
    const remaining = Math.max(0, MEDIA_LIMITS.MAX_GALLERY_PHOTOS - params.existingCount);
    return {
      ok: false,
      code: "GALLERY_LIMIT_EXCEEDED",
      message:
        remaining === 0
          ? `Galeri sudah penuh (${MEDIA_LIMITS.MAX_GALLERY_PHOTOS}/${MEDIA_LIMITS.MAX_GALLERY_PHOTOS} foto). Hapus foto lama terlebih dahulu.`
          : `Galeri maksimal ${MEDIA_LIMITS.MAX_GALLERY_PHOTOS} foto. Sisa slot tersedia: ${remaining} foto.`,
    };
  }
  return { ok: true };
}

/**
 * Validasi ukuran dan tipe file BGM MP3 (maksimal 5 MB).
 */
export function validateMp3File(file: { size: number; type: string; name: string }): MediaValidationResult {
  const isMp3Type =
    file.type === "audio/mpeg" ||
    file.type === "audio/mp3" ||
    file.name.toLowerCase().endsWith(".mp3");

  if (!isMp3Type) {
    return {
      ok: false,
      code: "INVALID_AUDIO_TYPE",
      message: "Format audio wajib berupa file .mp3.",
    };
  }

  if (file.size > MEDIA_LIMITS.MAX_MP3_UPLOAD_BYTES) {
    return {
      ok: false,
      code: "MP3_TOO_LARGE",
      message: "Ukuran MP3 melebihi batas maksimal 5 MB.",
    };
  }

  return { ok: true };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal membaca file gambar."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Kompresi gambar client-side menjadi WebP (< 300 KB target, sisi terpanjang <= 1600px)
 * sebelum diunggah langsung ke Cloudflare R2.
 */
export async function compressImageToWebP(file: File): Promise<CompressedImageResult> {
  const img = await loadImageElement(file);
  const naturalW = img.naturalWidth || img.width || 1200;
  const naturalH = img.naturalHeight || img.height || 1200;

  const longest = Math.max(naturalW, naturalH);
  const scale = longest > MEDIA_LIMITS.MAX_IMAGE_DIMENSION_PX
    ? MEDIA_LIMITS.MAX_IMAGE_DIMENSION_PX / longest
    : 1;

  const targetW = Math.max(1, Math.round(naturalW * scale));
  const targetH = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung kompresi Canvas 2D.");
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);

  const qualities = [0.82, 0.72, 0.62, 0.5];
  let bestBlob: Blob | null = null;
  let usedType: "image/webp" | "image/jpeg" = "image/webp";

  for (const q of qualities) {
    const candidate = await canvasToBlob(canvas, "image/webp", q);
    if (!candidate) break;
    bestBlob = candidate;
    if (candidate.size <= MEDIA_LIMITS.TARGET_WEBP_BYTES) {
      break;
    }
  }

  if (!bestBlob || bestBlob.type !== "image/webp") {
    usedType = "image/jpeg";
    bestBlob = await canvasToBlob(canvas, "image/jpeg", 0.78);
  }

  if (!bestBlob) {
    throw new Error("Gagal menghasilkan file gambar terkompresi.");
  }

  if (bestBlob.size > MEDIA_LIMITS.MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error("Ukuran foto setelah kompresi masih melebihi batas 2 MB.");
  }

  return {
    blob: bestBlob,
    byteSize: bestBlob.size,
    width: targetW,
    height: targetH,
    contentType: usedType,
  };
}
