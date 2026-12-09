import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Penanda versi build, untuk memastikan server menjalankan zip yang benar. */
export const BUILD_ID = "2026-12-09-a";

export function GET() {
  return NextResponse.json({ build: BUILD_ID, pages: ["/my", "/en", "/ae"] }, { headers: { "Cache-Control": "no-store" } });
}
