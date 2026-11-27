/**
 * Mode pembayaran sementara: "manual" = pelanggan scan QRIS statis milik pemilik platform,
 * lalu konfirmasi lewat WhatsApp; admin menandai lunas di /admin.
 * Dipakai di server dan browser, jadi hanya membaca variabel NEXT_PUBLIC_*.
 */
export function isManualPaymentMode(): boolean {
  return process.env.NEXT_PUBLIC_PAYMENT_MODE === "manual";
}

/** Nomor WhatsApp admin dalam format internasional tanpa "+", mis. 6281234567890. */
export function getAdminWhatsappNumber(): string {
  return (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP ?? "").replace(/[^0-9]/g, "");
}

/** Gambar QRIS statis pemilik platform. Ganti file ini dengan QRIS asli Anda. */
export const MANUAL_QRIS_IMAGE_PATH = "/payments/qris.png";

/** Batas waktu invoice manual sebelum otomatis kedaluwarsa. */
export const MANUAL_INVOICE_TTL_HOURS = 48;

export function buildManualPaymentWhatsappUrl(input: {
  gatewayRef: string;
  grossAmountLabel: string;
  itemLabel: string;
}): string | null {
  const phone = getAdminWhatsappNumber();
  if (!phone) return null;
  const text = [
    "Halo Admin Vowli, saya sudah membayar lewat QRIS.",
    "",
    `Kode pesanan: ${input.gatewayRef}`,
    `Paket: ${input.itemLabel}`,
    `Nominal: ${input.grossAmountLabel} (sudah termasuk kode unik)`,
    "",
    "Bukti pembayaran saya lampirkan di chat ini. Terima kasih.",
  ].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/** Kode unik 1–999 yang ditambahkan ke nominal QRIS manual agar mudah dicocokkan di mutasi. */
export const MANUAL_UNIQUE_CODE_MAX = 999;

/**
 * Memilih kode unik yang belum dipakai invoice pending lain dengan nominal dasar yang sama.
 * `usedCodes` berisi kode yang sedang dipakai; `random` bisa diganti saat pengujian.
 */
export function pickManualUniqueCode(
  usedCodes: ReadonlySet<number>,
  random: () => number = Math.random,
): number {
  const free: number[] = [];
  for (let code = 1; code <= MANUAL_UNIQUE_CODE_MAX; code += 1) {
    if (!usedCodes.has(code)) free.push(code);
  }
  if (free.length === 0) {
    return 1 + Math.floor(random() * MANUAL_UNIQUE_CODE_MAX);
  }
  return free[Math.floor(random() * free.length)]!;
}
