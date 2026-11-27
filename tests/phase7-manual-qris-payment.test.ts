import { afterEach, describe, expect, it } from "vitest";
import { createPaymentGatewayInvoice } from "@/lib/payments/gateway";
import { buildManualPaymentWhatsappUrl, isManualPaymentMode } from "@/lib/payments/mode";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("Pembayaran manual QRIS + konfirmasi WhatsApp", () => {
  it("membuat invoice manual tanpa memanggil Midtrans saat NEXT_PUBLIC_PAYMENT_MODE=manual", async () => {
    process.env.NEXT_PUBLIC_PAYMENT_MODE = "manual";
    process.env.PAYMENT_PROVIDER = "midtrans";
    process.env.PAYMENT_SERVER_KEY = "";
    expect(isManualPaymentMode()).toBe(true);

    const invoice = await createPaymentGatewayInvoice({
      gatewayRef: "VWL-20261126-ABC123",
      grossAmount: 99_000,
      paymentMethod: "qris",
      customerName: "Citra",
      customerEmail: "citra@example.com",
      itemDetails: [],
      appBaseUrl: "https://vowli.art/",
    });

    expect(invoice.provider).toBe("manual");
    expect(invoice.snapToken).toBeNull();
    expect(invoice.paymentUrl).toBe("https://vowli.art/checkout/manual/VWL-20261126-ABC123");
  });

  it("menyusun link WhatsApp berisi kode pesanan dan nominal", () => {
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP = "+62 812-3456-7890";
    const url = buildManualPaymentWhatsappUrl({
      gatewayRef: "VWL-20261126-ABC123",
      grossAmountLabel: "Rp99.000",
      itemLabel: "Paket Pro (1 tahun)",
    });
    expect(url).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
    const text = decodeURIComponent(url!.split("?text=")[1]!);
    expect(text).toContain("VWL-20261126-ABC123");
    expect(text).toContain("Rp99.000");
  });

  it("tidak membuat link WhatsApp bila nomor admin kosong", () => {
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP = "";
    expect(
      buildManualPaymentWhatsappUrl({ gatewayRef: "X", grossAmountLabel: "Rp1", itemLabel: "Y" }),
    ).toBeNull();
  });
});

describe("Kode unik nominal QRIS manual", () => {
  it("memilih kode 1–999 yang belum dipakai invoice pending lain", async () => {
    const { pickManualUniqueCode } = await import("@/lib/payments/mode");
    const used = new Set<number>();
    for (let i = 1; i <= 999; i += 1) if (i !== 427) used.add(i);
    expect(pickManualUniqueCode(used, () => 0.5)).toBe(427);

    const fresh = pickManualUniqueCode(new Set(), () => 0);
    expect(fresh).toBe(1);
    const last = pickManualUniqueCode(new Set(), () => 0.9999);
    expect(last).toBe(999);
  });
});
