import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Penanda versi build, untuk memastikan server menjalankan zip yang benar. */
const BUILD_ID = "2026-12-09-h";

export function GET() {
  return NextResponse.json({ build: BUILD_ID, pages: ["/my", "/en", "/ae"] }, { headers: { "Cache-Control": "no-store" } });
}
