"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { trackPixelOnce } from "@/lib/analytics/metaPixel";

/**
 * Memantau status pesanan QRIS manual. Begitu admin menandai lunas, halaman
 * dimuat ulang otomatis sehingga pembeli tidak perlu menekan apa pun.
 * Saat status lunas, event Purchase dikirim sekali per kode pesanan.
 */
export function PaymentStatusWatcher({
  gatewayRef,
  paid,
  amount,
  itemType,
}: {
  gatewayRef: string;
  paid: boolean;
  amount: number;
  itemType: string;
}) {
  const router = useRouter();
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  useEffect(() => {
    if (paid) {
      trackPixelOnce("Purchase", gatewayRef, { value: amount, currency: "IDR", content_name: itemType });
      return;
    }
    let stop = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/checkout/status?ref=${encodeURIComponent(gatewayRef)}`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as { transaction?: { status?: string } };
        if (stop) return;
        setCheckedAt(new Date());
        if (json.transaction?.status === "paid") router.refresh();
      } catch {
        /* jaringan putus: coba lagi di putaran berikutnya */
      }
    };
    const id = window.setInterval(() => void tick(), 15_000);
    const onVisible = () => void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [paid, gatewayRef, amount, itemType, router]);

  if (paid) return null;
  return (
    <p role="status" className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden />
      Halaman ini memantau pembayaran Anda dan berubah sendiri begitu lunas
      {checkedAt ? "" : "."}
      {checkedAt && (
        <span className="tabular-nums">
          {" "}(cek terakhir{" "}
          {checkedAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })})
        </span>
      )}
    </p>
  );
}
