"use client";

import { useEffect } from "react";
import { storeVoucher } from "@/lib/promo/storedVoucher";

/** Menangkap ?voucher=KODE (atau ?promo=) dari tautan iklan di halaman mana pun. */
export function VoucherCapture() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("voucher") ?? params.get("promo");
    if (code) storeVoucher(code);
  }, []);
  return null;
}
