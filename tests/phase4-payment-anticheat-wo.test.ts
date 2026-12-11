import { describe, expect, it } from "vitest";
import { GET as getGuestsRoot, POST as postGuestsRoot } from "@/app/api/guests/route";
import { GET as getExportRsvpCsv } from "@/app/api/invitations/[id]/rsvps/export/route";
import { PRICING } from "@/lib/constants";
import {
  computeCheckoutQuote,
  detectLiteTierViolations,
} from "@/lib/payments/pricing";
import {
  computeMidtransSignature,
  verifyMidtransWebhookSignature,
} from "@/lib/payments/signature";
import { handlePaymentWebhookPayload } from "@/lib/payments/webhookProcessor";
import { buildRsvpCsvContent } from "@/lib/rsvp/csv";
import { createDefaultInvitationContent } from "@/lib/validators";

describe("Fase 4 — Mesin Harga Server, Voucher LAUNCH20 & Pembatas Fitur Lite/Pro", () => {
  const launch20 = {
    code: "LAUNCH20",
    discount_type: "fixed" as const,
    discount_value: 20_000,
    applicable_items: ["pro"],
    max_uses: 1000,
    used_count: 15,
    is_active: true,
    expires_at: null,
  };

  it("menghitung harga QRIS, biaya VA Rp4.440, Order Bump QR, perpanjangan, dan kuota WO secara presisi", () => {
    const proPromo = computeCheckoutQuote({
      itemType: "pro",
      paymentMethod: "qris",
      voucher: launch20,
    });
    expect(proPromo.grossAmount).toBe(79_000);
    expect(proPromo.adminFee).toBe(0);
    expect(proPromo.appliedVoucherCode).toBe("LAUNCH20");
    expect(proPromo.itemDetails.reduce((s, x) => s + x.price * x.quantity, 0)).toBe(
      proPromo.grossAmount,
    );

    const proVaWithBump = computeCheckoutQuote({
      itemType: "pro",
      paymentMethod: "va",
      addQrCheckin: true,
      voucher: launch20,
    });
    expect(proVaWithBump.grossAmount).toBe(
      99_000 + PRICING.ORDER_BUMP_QR_IDR - 20_000 + PRICING.VA_ADMIN_FEE_IDR,
    );
    expect(proVaWithBump.itemDetails.reduce((s, x) => s + x.price * x.quantity, 0)).toBe(
      proVaWithBump.grossAmount,
    );

    const liteIgnoreLaunch20 = computeCheckoutQuote({
      itemType: "lite",
      paymentMethod: "qris",
      voucher: launch20,
    });
    expect(liteIgnoreLaunch20.grossAmount).toBe(49_000);
    expect(liteIgnoreLaunch20.appliedVoucherCode).toBeNull();

    const renewLite = computeCheckoutQuote({
      itemType: "renew_1y",
      paymentMethod: "qris",
      existingInvitationTier: "lite",
    });
    expect(renewLite.grossAmount).toBe(29_000);

    const renewPro = computeCheckoutQuote({
      itemType: "renew_1y",
      paymentMethod: "qris",
      existingInvitationTier: "pro",
    });
    expect(renewPro.grossAmount).toBe(39_000);

    const wo25 = computeCheckoutQuote({
      itemType: "quota_25",
      paymentMethod: "qris",
    });
    expect(wo25.grossAmount).toBe(650_000);
  });

  it("memblokir checkout Lite apabila draf memakai tema 3D Pro, atau MP3 kustom/video galeri, dan mengizinkan BGM YouTube", () => {
    const proDraft = createDefaultInvitationContent({ theme_id: "blue-moon" });
    expect(detectLiteTierViolations(proDraft).length).toBeGreaterThanOrEqual(1);

    const cleanLiteDraft = createDefaultInvitationContent({ theme_id: "jardin-ivoire" });
    expect(detectLiteTierViolations(cleanLiteDraft)).toEqual([]);

    const liteWithVideo = {
      ...cleanLiteDraft,
      gallery: {
        ...cleanLiteDraft.gallery,
        youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      },
    };
    expect(detectLiteTierViolations(liteWithVideo).length).toBe(1);

    // Musik latar link YouTube boleh dipakai semua paket (termasuk Lite)
    const liteWithYoutubeBgm = {
      ...cleanLiteDraft,
      bgm: {
        ...cleanLiteDraft.bgm,
        enabled: true,
        source: "youtube" as const,
        youtube_url: "https://youtu.be/dQw4w9WgXcQ",
        youtube_id: "dQw4w9WgXcQ",
      },
    };
    expect(detectLiteTierViolations(liteWithYoutubeBgm)).toEqual([]);
  });
});

describe("Fase 4 — Cryptographic Signature Webhook (timingSafeEqual) & Idempotensi Anti-Ganda", () => {
  const testServerKey = "SB-Mid-server-VowliSecretKey2026";
  const orderId = "VWL-20261124-A1B2C3D4E5F6";
  const statusCode = "200";
  const grossAmount = "79000.00";

  it("memverifikasi signature SHA-512 asli dan menolak manipulasi nominal", () => {
    const validSig = computeMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      serverKey: testServerKey,
    });

    expect(
      verifyMidtransWebhookSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: validSig,
        serverKey: testServerKey,
      }),
    ).toBe(true);

    // Manipulasi gross_amount oleh penyerang wajib ditolak
    expect(
      verifyMidtransWebhookSignature({
        orderId,
        statusCode,
        grossAmount: "1000.00",
        signatureKey: validSig,
        serverKey: testServerKey,
      }),
    ).toBe(false);
  });

  it("menolak signature palsu dengan HTTP 401 dan memastikan pengiriman webhook ganda tidak menggandakan kuota/aktivasi", async () => {
    let quotaBalance = 0;
    const processedRefs = new Set<string>();
    const logs: Array<{ signatureValid: boolean; outcome: string }> = [];

    const deps = {
      serverKey: testServerKey,
      async processPaidRpc(gatewayRef: string) {
        if (processedRefs.has(gatewayRef)) {
          return { outcome: "already_processed" };
        }
        processedRefs.add(gatewayRef);
        quotaBalance += 10;
        return { outcome: "processed" };
      },
      async markUnpaidStatus() {},
      async writeWebhookLog(entry: { signatureValid: boolean; outcome: string }) {
        logs.push({ signatureValid: entry.signatureValid, outcome: entry.outcome });
      },
    };

    // 1. Percobaan webhook palsu -> HTTP 401, saldo tidak berubah
    const forged = await handlePaymentWebhookPayload(
      {
        order_id: orderId,
        status_code: statusCode,
        gross_amount: "350000.00",
        signature_key: "f".repeat(128),
        transaction_status: "settlement",
      },
      deps,
    );
    expect(forged.httpStatus).toBe(401);
    expect(quotaBalance).toBe(0);

    // 2. Webhook valid pertama -> HTTP 200 processed, saldo +10
    const realSig = computeMidtransSignature({
      orderId,
      statusCode,
      grossAmount: "350000.00",
      serverKey: testServerKey,
    });

    const firstValid = await handlePaymentWebhookPayload(
      {
        order_id: orderId,
        status_code: statusCode,
        gross_amount: "350000.00",
        signature_key: realSig,
        transaction_status: "settlement",
        fraud_status: "accept",
      },
      deps,
    );
    expect(firstValid.httpStatus).toBe(200);
    expect(firstValid.body.outcome).toBe("processed");
    expect(quotaBalance).toBe(10);

    // 3. Webhook duplikat kedua & ketiga -> HTTP 200 already_processed, saldo TETAP 10 (tidak jadi 20/30!)
    const duplicateSecond = await handlePaymentWebhookPayload(
      {
        order_id: orderId,
        status_code: statusCode,
        gross_amount: "350000.00",
        signature_key: realSig,
        transaction_status: "settlement",
      },
      deps,
    );
    expect(duplicateSecond.httpStatus).toBe(200);
    expect(duplicateSecond.body.outcome).toBe("already_processed");
    expect(quotaBalance).toBe(10);
    expect(logs).toHaveLength(3);
  });
});

describe("Fase 4 — Payment Gate HTTP 403 Generator WA & Export CSV RSVP Jumlah_Pax", () => {
  it("menolak akses daftar tamu WA dan Export CSV dengan HTTP 403 saat draf", async () => {
    const sampleId = "550e8400-e29b-41d4-a716-446655440000";

    const getGuestsRes = await getGuestsRoot(
      new Request(`http://localhost/api/guests?invitation_id=${sampleId}`),
    );
    expect(getGuestsRes.status).toBe(403);

    const postGuestsRes = await postGuestsRoot(
      new Request("http://localhost/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitation_id: sampleId,
          raw_names: "Bapak Hendra, Ibu Sari",
        }),
      }),
    );
    expect(postGuestsRes.status).toBe(403);

    const exportCsvRes = await getExportRsvpCsv(
      new Request(`http://localhost/api/invitations/${sampleId}/rsvps/export`),
      { params: Promise.resolve({ id: sampleId }) },
    );
    expect(exportCsvRes.status).toBe(403);
  });

  it("menghasilkan CSV RSVP dengan kolom Jumlah_Pax dan netralisasi injeksi formula spreadsheet", () => {
    const csv = buildRsvpCsvContent([
      {
        guest_name: "Bapak Hendra",
        attendance: "Hadir",
        pax: 4,
        message: "Selamat berbahagia!",
        is_hidden: false,
        created_at: "2026-11-24T12:00:00Z",
      },
      {
        guest_name: "=HYPERLINK(\"http://evil\")",
        attendance: "Tidak Hadir",
        pax: 1,
        message: "+SUM(1,2)",
        is_hidden: true,
      },
    ]);

    expect(csv).toContain('"Nama","Status","Jumlah_Pax","Ucapan","Tersembunyi","Pilihan_Makanan","Waktu_Kirim"');
    expect(csv).toContain('"Bapak Hendra","Hadir","4","Selamat berbahagia!","Tidak"');
    expect(csv).toContain('"\'=HYPERLINK(""http://evil"")"');
    expect(csv).toContain('"\'+SUM(1,2)"');
  });
});
