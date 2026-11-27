import "server-only";
import { NextResponse } from "next/server";

/**
 * Mencatat pesan error database di log server, lalu mengirim pesan umum ke browser.
 * Pesan mentah Postgres/PostgREST bisa membocorkan nama tabel, kolom, atau kebijakan.
 */
export function dbErrorResponse(params: {
  code: string;
  message: string;
  error: { message?: string; code?: string } | null | undefined;
  status?: number;
  context?: string;
}): NextResponse {
  const detail = params.error?.message ?? "unknown";
  console.error(
    `[vowli] ${params.context ?? params.code}: ${detail}${params.error?.code ? ` (pg ${params.error.code})` : ""}`,
  );
  return NextResponse.json(
    { error: { code: params.code, message: params.message } },
    { status: params.status ?? 500 },
  );
}
