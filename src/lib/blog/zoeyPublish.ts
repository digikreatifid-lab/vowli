import "server-only";
import { NextResponse } from "next/server";
import { hitRateLimit } from "@/lib/http/rateLimit";

/** Batas terbit otomatis oleh Zoey per 24 jam (semua artikel digabung). */
export const ZOEY_MAX_PUBLISH_PER_DAY = 3;
const MAX_SCHEDULE_AHEAD_MS = 60 * 24 * 3600 * 1000;

export type PublishFields = { status: "draft"; published_at: null } | { status: "published"; published_at: string };

/**
 * Menentukan status artikel dari permintaan Zoey. Draf adalah bawaan. Terbit otomatis hanya bila pemilik
 * menyalakannya (ZOEY_AUTO_PUBLISH=true), dibatasi jumlah per hari, dan jadwal tayang tidak boleh lampau jauh
 * atau lebih dari 60 hari ke depan. Mengembalikan NextResponse bila ditolak.
 */
export async function resolvePublishFields(opts: { publish: boolean; publish_at?: string }): Promise<PublishFields | NextResponse> {
  if (!opts.publish) return { status: "draft", published_at: null };
  if (process.env.ZOEY_AUTO_PUBLISH !== "true") {
    return NextResponse.json(
      { error: { code: "PUBLISH_DISABLED", message: "Terbit otomatis belum dinyalakan pemilik. Simpan sebagai draf." } },
      { status: 403 },
    );
  }
  const now = Date.now();
  let at = now;
  if (opts.publish_at) {
    at = Date.parse(opts.publish_at);
    if (!Number.isFinite(at) || at > now + MAX_SCHEDULE_AHEAD_MS || at < now - 5 * 60 * 1000) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Jadwal tayang harus antara sekarang dan 60 hari ke depan." } },
        { status: 400 },
      );
    }
  }
  if (!(await hitRateLimit("zoey:artikel:publish", ZOEY_MAX_PUBLISH_PER_DAY, 86400))) {
    return NextResponse.json(
      { error: { code: "PUBLISH_LIMIT", message: `Batas terbit otomatis ${ZOEY_MAX_PUBLISH_PER_DAY} artikel per hari tercapai. Simpan sebagai draf.` } },
      { status: 429 },
    );
  }
  return { status: "published", published_at: new Date(at).toISOString() };
}
