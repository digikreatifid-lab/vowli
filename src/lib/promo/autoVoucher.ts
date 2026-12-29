/** Promo pilihan owner di /admin → Harga yang saat ini masih berlaku. */
export interface FeaturedVoucher {
  code: string;
  /** Jenis paket tempat voucher berlaku (lite, pro, gold, renew_1y, quota_10, quota_25). */
  items: string[];
}

/**
 * Urutan kode yang dicoba otomatis di kolom voucher:
 * 1. kode di tautan yang sedang dibuka (?voucher=KODE),
 * 2. promo pilihan owner di admin, bila berlaku untuk paket ini,
 * 3. kode lama dari tautan iklan yang tersimpan di browser.
 * Pemanggil mencoba satu per satu sampai server menerima salah satunya.
 */
export function autoVoucherCandidates(input: {
  urlCode: string | null;
  featured: FeaturedVoucher | null;
  storedCode: string | null;
  itemType: string;
}): string[] {
  const { urlCode, featured, storedCode, itemType } = input;
  const featuredFits = Boolean(featured?.items.includes(itemType));
  const out: string[] = [];
  const add = (code: string | null | undefined) => {
    if (!code || out.includes(code)) return;
    // Promo pilihan owner sudah diketahui tidak berlaku untuk paket ini: jangan dicoba.
    if (featured && code === featured.code && !featuredFits) return;
    out.push(code);
  };
  add(urlCode);
  add(featured?.code);
  add(storedCode);
  return out;
}
