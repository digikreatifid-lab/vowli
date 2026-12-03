/**
 * Kode voucher dari tautan iklan (?voucher=KODE) disimpan di browser selama 30 hari
 * supaya terisi otomatis di builder / portal WO, walau pengguna daftar dulu.
 */
const KEY = "vowli_voucher";
const TTL_MS = 30 * 86_400_000;

export function normalizeVoucherCode(raw: string | null | undefined): string | null {
  const code = (raw ?? "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 40);
  return code.length >= 3 ? code : null;
}

export function storeVoucher(raw: string | null | undefined): void {
  const code = normalizeVoucherCode(raw);
  if (!code || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* storage penuh / diblokir: abaikan */
  }
}

export function readStoredVoucher(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { code?: string; at?: number };
    if (!v.code || !v.at || Date.now() - v.at > TTL_MS) return null;
    return normalizeVoucherCode(v.code);
  } catch {
    return null;
  }
}
