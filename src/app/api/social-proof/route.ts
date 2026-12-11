import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const WINDOW_DAYS = 14;
const MAX_ITEMS = 8;

let cache: { at: number; items: ProofItem[] } | null = null;

interface ProofItem {
  name: string;
  tier: "lite" | "pro";
  paidAt: string;
}

/** Hanya nama depan (maks. 12 huruf) supaya identitas pembeli tidak terbuka. */
function firstName(full: string): string | null {
  const first = full.trim().split(/\s+/)[0] ?? "";
  const clean = first.replace(/[^\p{L}'.-]/gu, "").slice(0, 12);
  if (clean.length < 2) return null;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Notifikasi bukti sosial: pembelian ASLI (status paid) 14 hari terakhir.
 * Tanpa pembelian asli, daftar kosong dan notifikasi tidak muncul. Tidak ada data karangan.
 * Matikan dengan env SOCIAL_PROOF=off.
 */
export async function GET() {
  if (process.env.SOCIAL_PROOF === "off") return NextResponse.json({ items: [] });
  if (cache && Date.now() - cache.at < 120_000) return NextResponse.json({ items: cache.items });

  try {
    const admin = createSupabaseAdminClient();
    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
    const { data } = await admin
      .from("transactions")
      .select("item_type, paid_at, user_id")
      .eq("status", "paid")
      .in("item_type", ["lite", "pro"])
      .gte("paid_at", since)
      .order("paid_at", { ascending: false })
      .limit(30);

    const rows = data ?? [];
    const ids = Array.from(new Set(rows.map((r) => r.user_id)));
    const names = new Map<string, string>();
    if (ids.length > 0) {
      const { data: profs } = await admin.from("profiles").select("id, name").in("id", ids);
      for (const p of profs ?? []) names.set(p.id, p.name);
    }

    const items: ProofItem[] = [];
    for (const r of rows) {
      const n = firstName(names.get(r.user_id) ?? "");
      if (!n || !r.paid_at) continue;
      items.push({ name: n, tier: r.item_type === "pro" ? "pro" : "lite", paidAt: r.paid_at });
      if (items.length >= MAX_ITEMS) break;
    }
    cache = { at: Date.now(), items };
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
