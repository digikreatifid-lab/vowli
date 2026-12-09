import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminClient } from "@/app/admin/AdminClient";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { DEFAULT_PRICE_TABLE, normalizePricingSettings } from "@/lib/payments/priceTable";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { THEME_LIST } from "@/themes/registry";

export const metadata: Metadata = {
  title: "Panel Owner Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!isSupabaseConfigured()) {
    return (
      <AdminClient
        mode="local"
        stats={{
          totalGmvIdr: 1_177_000,
          paidTransactionsCount: 5,
          activeInvitationsCount: 4,
          draftInvitationsCount: 2,
          resellersCount: 1,
          totalWoQuotaCirculation: 9,
        }}
        initialTransactions={[
          {
            id: "tx-0",
            gateway_ref: "VWL-20261126-7C21D0E4B9A1",
            item_type: "lite",
            payment_method: "qris",
            gross_amount: 49_000,
            status: "pending",
            paid_at: null,
            created_at: "2026-11-26T12:05:00Z",
          },
          {
            id: "tx-1",
            gateway_ref: "VWL-20261124-9F81A2B3C4D5",
            item_type: "pro",
            payment_method: "qris",
            gross_amount: 79_000,
            status: "paid",
            paid_at: "2026-11-24T11:20:00Z",
            created_at: "2026-11-24T11:19:10Z",
          },
          {
            id: "tx-2",
            gateway_ref: "VWL-20261124-4D32E1F09A88",
            item_type: "quota_10",
            payment_method: "qris",
            gross_amount: 350_000,
            status: "paid",
            paid_at: "2026-11-24T10:05:00Z",
            created_at: "2026-11-24T10:03:45Z",
          },
        ]}
        initialWebhookLogs={[
          {
            id: "wh-1",
            gateway_provider: "midtrans",
            gateway_ref: "VWL-20261124-9F81A2B3C4D5",
            signature_valid: true,
            event_status: "settlement",
            outcome: "processed",
            created_at: "2026-11-24T11:20:00Z",
          },
        ]}
        initialPricing={{ prices: DEFAULT_PRICE_TABLE, featuredVoucherCode: "LAUNCH20" }}
        initialVouchers={[
          {
            code: "LAUNCH20",
            description: "Potongan peluncuran Rp20.000 paket Pro",
            discount_type: "fixed",
            discount_value: 20_000,
            applicable_items: ["pro"],
            max_uses: 1000,
            used_count: 14,
            is_active: true,
            expires_at: null,
          },
        ]}
        initialThemes={THEME_LIST.map((t) => ({
          id: t.id,
          name: t.name,
          min_tier: t.minTier,
          supports_3d: t.supports3d,
          is_active: true,
        }))}
        initialResellers={[
          {
            user_id: "wo-1",
            brand_name: "Aurelia Wedding Planner",
            wa_number: "@aurelia.wedding",
            quota_balance: 9,
            quota_expires_at: "2027-11-24T00:00:00Z",
          },
        ]}
      />
    );
  }

  const adminCheck = await verifyAdminSession();
  if (!adminCheck.ok) {
    if (adminCheck.reason === "unauthenticated") {
      redirect("/login?next=/admin");
    }
    notFound();
  }

  const db = adminCheck.adminClient;
  const [
    { data: txRows },
    { data: invRows },
    { data: whRows },
    { data: voucherRows },
    { data: themeRows },
    { data: resellerRows },
    { data: pricingRow },
  ] = await Promise.all([
    db
      .from("transactions")
      .select("id, user_id, gateway_ref, item_type, payment_method, gross_amount, status, paid_at, created_at, gateway_provider, addons_json")
      .order("created_at", { ascending: false })
      .limit(100),
    db.from("invitations").select("status"),
    db
      .from("payment_webhook_logs")
      .select("id, gateway_provider, gateway_ref, signature_valid, event_status, outcome, created_at")
      .order("created_at", { ascending: false })
      .limit(60),
    db.from("vouchers").select("*").order("created_at", { ascending: false }),
    db.from("themes").select("id, name, min_tier, supports_3d, is_active").order("sort_order"),
    db
      .from("reseller_profiles")
      .select("user_id, brand_name, wa_number, quota_balance, quota_expires_at")
      .order("quota_balance", { ascending: false }),
    db.from("app_settings").select("value").eq("key", "pricing").maybeSingle(),
  ]);

  // Email pembeli untuk daftar invoice (mudah dicocokkan dan dihubungi, termasuk pelanggan luar negeri).
  const txUserIds = [...new Set((txRows ?? []).map((t) => t.user_id).filter(Boolean))];
  const { data: txProfiles } = txUserIds.length
    ? await db.from("profiles").select("id, email, name").in("id", txUserIds)
    : { data: [] as Array<{ id: string; email: string | null; name: string }> };
  const profileById = new Map((txProfiles ?? []).map((p) => [p.id, p]));
  const CURRENCY_COUNTRY: Record<string, string> = { myr: "MY", sgd: "SG", gbp: "GB", usd: "US", aed: "AE" };

  const allTx = (txRows ?? []).map(({ gateway_provider, addons_json, user_id, ...t }) => {
    const addons = (addons_json ?? {}) as Record<string, unknown>;
    const isStripe = gateway_provider === "stripe" || gateway_provider === "dodo";
    const currency = isStripe && typeof addons.currency === "string" ? addons.currency.toLowerCase() : "idr";
    const prof = user_id ? profileById.get(user_id) : undefined;
    return {
      ...t,
      amount_label: isStripe && typeof addons.display === "string" ? addons.display : undefined,
      // payment_method bernilai "qris" hanya sebagai isian bawaan untuk Stripe, jadi tampilkan metode yang benar.
      method_label: isStripe ? `Kartu · ${gateway_provider === "dodo" ? "Dodo" : "Stripe"} (${currency.toUpperCase()})` : undefined,
      origin: (isStripe ? "stripe" : "local") as "stripe" | "local",
      country: isStripe ? (CURRENCY_COUNTRY[currency] ?? "") : "ID",
      customer_email: prof?.email ?? null,
      customer_name: prof?.name ?? null,
    };
  });
  const paidTx = allTx.filter((t) => t.status === "paid" && !t.amount_label);
  const totalGmvIdr = paidTx.reduce((sum, t) => sum + t.gross_amount, 0);
  // Pendapatan per mata uang: IDR dari transaksi lokal, mata uang lain dari Stripe.
  const revMap = new Map<string, { currency: string; total: number; count: number }>();
  for (const t of allTx) {
    if (t.status !== "paid") continue;
    const cur = t.origin === "stripe" ? (t.method_label?.match(/\(([A-Z]{3})\)/)?.[1] ?? "?") : "IDR";
    const cur0 = revMap.get(cur) ?? { currency: cur, total: 0, count: 0 };
    cur0.total += t.gross_amount;
    cur0.count += 1;
    revMap.set(cur, cur0);
  }
  const revenueByCurrency = [...revMap.values()].sort((a, b) => (a.currency === "IDR" ? -1 : b.currency === "IDR" ? 1 : a.currency.localeCompare(b.currency)));
  const allInv = invRows ?? [];
  const activeInvitationsCount = allInv.filter((i) => i.status === "active").length;
  const draftInvitationsCount = allInv.filter((i) => i.status === "draft").length;
  const allWo = resellerRows ?? [];
  const totalWoQuotaCirculation = allWo.reduce((sum, r) => sum + r.quota_balance, 0);

  return (
    <AdminClient
      mode="cloud"
      stats={{
        totalGmvIdr,
        revenueByCurrency,
        paidTransactionsCount: paidTx.length,
        activeInvitationsCount,
        draftInvitationsCount,
        resellersCount: allWo.length,
        totalWoQuotaCirculation,
      }}
      initialTransactions={allTx}
      initialWebhookLogs={whRows ?? []}
      initialVouchers={voucherRows ?? []}
      initialPricing={normalizePricingSettings(pricingRow?.value ?? null)}
      initialThemes={themeRows ?? []}
      initialResellers={allWo}
    />
  );
}
