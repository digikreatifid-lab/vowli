import { describe, expect, it } from "vitest";
import { normalizeVoucherCode } from "@/lib/promo/storedVoucher";
import { safeNextPath } from "@/lib/http/safeNextPath";

describe("Fase 10 — alur iklan ke pembayaran", () => {
  it("menormalkan kode voucher dari tautan iklan", () => {
    expect(normalizeVoucherCode(" launch20 ")).toBe("LAUNCH20");
    expect(normalizeVoucherCode("hemat-25<script>")).toBe("HEMAT-25SCRIPT");
    expect(normalizeVoucherCode("ab")).toBeNull();
    expect(normalizeVoucherCode(null)).toBeNull();
  });

  it("tujuan setelah daftar tetap path internal", () => {
    expect(safeNextPath("/mulai?theme=ulos-toba&voucher=X", "/mulai")).toBe("/mulai?theme=ulos-toba&voucher=X");
    expect(safeNextPath("//evil.com", "/mulai")).toBe("/mulai");
    expect(safeNextPath("https://evil.com", "/mulai")).toBe("/mulai");
  });
});
