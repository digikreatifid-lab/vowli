import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { formatRupiah } from "@/lib/format";
import { getActivePaymentServerKey, isMockPaymentAllowed } from "@/lib/payments/gateway";
import { computeMidtransSignature } from "@/lib/payments/signature";
import { handlePaymentWebhookPayload } from "@/lib/payments/webhookProcessor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Simulator Pembayaran QRIS (Dev)",
  robots: { index: false, follow: false },
};

export default async function MockCheckoutPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  if (!isMockPaymentAllowed() || !isSupabaseConfigured()) {
    notFound();
  }

  const { ref } = await params;
  const admin = createSupabaseAdminClient();
  const { data: tx } = await admin
    .from("transactions")
    .select("id, gateway_ref, item_type, gross_amount, status")
    .eq("gateway_ref", ref)
    .maybeSingle();

  if (!tx) {
    notFound();
  }

  async function simulateSignedSettlement() {
    "use server";
    if (!isMockPaymentAllowed() || !isSupabaseConfigured()) {
      return;
    }

    const srvAdmin = createSupabaseAdminClient();
    const { data: currentTx } = await srvAdmin
      .from("transactions")
      .select("gateway_ref, gross_amount")
      .eq("gateway_ref", ref)
      .maybeSingle();

    if (!currentTx) return;

    const serverKey = getActivePaymentServerKey();
    const statusCode = "200";
    const grossStr = `${currentTx.gross_amount}.00`;
    const signatureKey = computeMidtransSignature({
      orderId: currentTx.gateway_ref,
      statusCode,
      grossAmount: grossStr,
      serverKey,
    });

    await handlePaymentWebhookPayload(
      {
        order_id: currentTx.gateway_ref,
        status_code: statusCode,
        gross_amount: grossStr,
        signature_key: signatureKey,
        transaction_status: "settlement",
        fraud_status: "accept",
      },
      {
        serverKey,
        async processPaidRpc(gatewayRef, grossAmount) {
          const { data, error } = await srvAdmin.rpc("process_paid_transaction", {
            p_gateway_ref: gatewayRef,
            p_gross_amount: grossAmount,
          });
          if (error) return { outcome: "failed", errorCode: error.message };
          const rec =
            typeof data === "object" && data !== null && !Array.isArray(data)
              ? (data as Record<string, unknown>)
              : {};
          return { outcome: String(rec.outcome ?? "processed") };
        },
        async markUnpaidStatus(gatewayRef, nextStatus) {
          await srvAdmin
            .from("transactions")
            .update({ status: nextStatus })
            .eq("gateway_ref", gatewayRef)
            .eq("status", "pending");
        },
        async writeWebhookLog(entry) {
          await srvAdmin.from("payment_webhook_logs").insert({
            gateway_provider: "mock",
            gateway_ref: entry.gatewayRef,
            signature_valid: entry.signatureValid,
            event_status: entry.eventStatus,
            outcome: entry.outcome,
            raw_payload: entry.rawPayload,
          });
        },
      },
    );

    redirect(`/checkout/finish?ref=${encodeURIComponent(ref)}`);
  }

  return (
    <main className="min-h-screen bg-[#F4F6F9] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-5 text-center shadow-xs">
        <span className="inline-block px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
          SIMULATOR QRIS DEV (BERTANDA TANGAN SHA-512)
        </span>
        <div className="space-y-1">
          <div className="text-xs font-mono-tabular text-slate-500">{tx.gateway_ref}</div>
          <div className="text-2xl font-bold tabular-nums text-slate-900">
            {formatRupiah(tx.gross_amount)}
          </div>
          <div className="text-xs text-slate-500">Item: {tx.item_type}</div>
        </div>
        <form action={simulateSignedSettlement}>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            Simulasikan Pembayaran Lunas (Kirim Webhook Signed)
          </button>
        </form>
      </div>
    </main>
  );
}
