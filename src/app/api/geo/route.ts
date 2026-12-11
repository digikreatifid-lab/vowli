import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Negara pengunjung dari header Cloudflare (cf-ipcountry). Kosong bila tidak tersedia. */
export async function GET(request: Request) {
  const raw = (request.headers.get("cf-ipcountry") ?? request.headers.get("x-vercel-ip-country") ?? "").toUpperCase();
  const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
  return NextResponse.json({ country }, { headers: { "Cache-Control": "no-store" } });
}
