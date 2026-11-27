import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const db: { tables: Record<string, Row[]>; upserts: Array<{ table: string; row: Row }>; updates: Array<{ table: string; patch: Row; eq: [string, unknown] }> } = {
  tables: {},
  upserts: [],
  updates: [],
};
const auth = { admin: true as boolean | "anon", user: { id: "u1" } as { id: string } | null };

function fakeClient() {
  return {
    auth: { getUser: async () => ({ data: { user: auth.user } }) },
    rpc: async () => ({ data: true }),
    from(table: string) {
      const rows = () => db.tables[table] ?? [];
      const q = {
        _eq: null as [string, unknown] | null,
        select() {
          return q;
        },
        eq(col: string, val: unknown) {
          q._eq = [col, val];
          return q;
        },
        async maybeSingle() {
          const hit = rows().find((r) => (q._eq ? r[q._eq[0]] === q._eq[1] : true));
          return { data: hit ?? null, error: null };
        },
        async single() {
          return { data: db.upserts.at(-1)?.row ?? null, error: null };
        },
        upsert(row: Row) {
          db.upserts.push({ table, row });
          db.tables[table] = [...rows().filter((r) => r.key !== row.key && r.code !== row.code), row];
          return q;
        },
        update(patch: Row) {
          return {
            eq: async (col: string, val: unknown) => {
              db.updates.push({ table, patch, eq: [col, val] });
              return { error: null };
            },
          };
        },
      };
      return q;
    },
  };
}

vi.mock("@/lib/supabase/status", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fakeClient() }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => fakeClient() }));
vi.mock("@/lib/admin/requireAdmin", () => ({
  verifyAdminSession: async () => {
    if (auth.admin === "anon") return { ok: false, reason: "unauthenticated" };
    if (!auth.admin) return { ok: false, reason: "forbidden" };
    return { ok: true, userId: "admin", adminClient: fakeClient() };
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));

import { PUT as putPricing } from "@/app/api/admin/pricing/route";
import { PATCH as patchVoucher, POST as postVoucher } from "@/app/api/admin/vouchers/route";
import { POST as postCreate } from "@/app/api/checkout/create/route";
import { POST as postQuote } from "@/app/api/checkout/quote/route";
import { DEFAULT_PRICE_TABLE } from "@/lib/payments/priceTable";
import { getFeaturedPromo, getPricingSettings, invalidatePricingCache } from "@/lib/payments/pricingSettings";

const req = (body: unknown, method = "POST") =>
  new Request("http://x/api", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

const voucher = (over: Row = {}): Row => ({
  code: "HEMAT10",
  discount_type: "percent",
  discount_value: 10,
  applicable_items: ["pro", "lite"],
  max_uses: null,
  used_count: 0,
  is_active: true,
  expires_at: null,
  ...over,
});

beforeEach(() => {
  process.env.SUPABASE_SERVICE_ROLE_KEY = "x".repeat(30);
  db.tables = {};
  db.upserts = [];
  db.updates = [];
  auth.admin = true;
  auth.user = { id: "u1" };
  invalidatePricingCache();
});

describe("PUT /api/admin/pricing", () => {
  const valid = { prices: { ...DEFAULT_PRICE_TABLE, PRO_IDR: 120_000 }, featured_voucher_code: null };

  it("menolak non-admin (403) dan belum login (401), tanpa menulis apa pun", async () => {
    auth.admin = false;
    expect((await putPricing(req(valid, "PUT"))).status).toBe(403);
    auth.admin = "anon";
    expect((await putPricing(req(valid, "PUT"))).status).toBe(401);
    expect(db.upserts).toHaveLength(0);
  });

  it("menolak harga tidak masuk akal", async () => {
    for (const bad of [0, 999, -5, 99_000.5, 60_000_000, "99000"]) {
      const res = await putPricing(req({ ...valid, prices: { ...valid.prices, PRO_IDR: bad } }, "PUT"));
      expect(res.status, String(bad)).toBe(400);
    }
    expect((await putPricing(req({ prices: { LITE_IDR: 1000 } }, "PUT"))).status).toBe(400);
    expect(db.upserts).toHaveLength(0);
  });

  it("admin menyimpan harga: tersimpan di app_settings dan langsung terbaca (cache dibuang)", async () => {
    expect((await getPricingSettings()).prices.PRO_IDR).toBe(99_000);
    const res = await putPricing(req(valid, "PUT"));
    expect(res.status).toBe(200);
    expect(db.upserts[0]?.table).toBe("app_settings");
    expect(db.upserts[0]?.row.key).toBe("pricing");
    expect((await getPricingSettings()).prices.PRO_IDR).toBe(120_000);
  });

  it("kode promo unggulan dinormalkan jadi huruf besar", async () => {
    await putPricing(req({ ...valid, featured_voucher_code: "hemat10" }, "PUT"));
    expect((await getPricingSettings()).featuredVoucherCode).toBe("HEMAT10");
  });
});

describe("pengaturan harga di sisi pembaca", () => {
  it("jatuh ke harga bawaan bila baris belum ada atau kunci rusak", async () => {
    expect((await getPricingSettings()).prices).toEqual(DEFAULT_PRICE_TABLE);
    db.tables.app_settings = [{ key: "pricing", value: { LITE_IDR: "abc", PRO_IDR: 0, RENEW_LITE_IDR: 31_000 } }];
    invalidatePricingCache();
    const s = await getPricingSettings();
    expect(s.prices.LITE_IDR).toBe(49_000);
    expect(s.prices.PRO_IDR).toBe(99_000);
    expect(s.prices.RENEW_LITE_IDR).toBe(31_000);
  });

  it("promo unggulan hanya tampil bila voucher valid untuk Pro", async () => {
    const settings = { prices: DEFAULT_PRICE_TABLE, featuredVoucherCode: "HEMAT10" };
    db.tables.vouchers = [voucher()];
    expect(await getFeaturedPromo(settings)).toEqual({ code: "HEMAT10", discountIdr: 9_900 });
    for (const over of [
      { is_active: false },
      { expires_at: "2020-01-01T00:00:00Z" },
      { max_uses: 5, used_count: 5 },
      { applicable_items: ["lite"] },
    ]) {
      db.tables.vouchers = [voucher(over)];
      expect(await getFeaturedPromo(settings), JSON.stringify(over)).toBeNull();
    }
    expect(await getFeaturedPromo({ ...settings, featuredVoucherCode: null })).toBeNull();
  });
});

describe("/api/admin/vouchers", () => {
  it("membuat voucher: kode jadi huruf besar, tanggal akhir = 23:59:59 WIB", async () => {
    const res = await postVoucher(
      req({ code: "hemat10", discount_type: "percent", discount_value: 10, applicable_items: ["lite", "pro"], max_uses: null, expires_on: "2026-12-31" }),
    );
    expect(res.status).toBe(201);
    const row = db.upserts[0]!.row;
    expect(row.code).toBe("HEMAT10");
    expect(row.max_uses).toBeNull();
    expect(row.expires_at).toBe("2026-12-31T16:59:59.000Z");
    expect(row.is_active).toBe(true);
  });

  it("menolak persen >100, kode berisi spasi/simbol, paket kosong, dan non-admin", async () => {
    const base = { code: "ABC", discount_type: "fixed", discount_value: 5000, applicable_items: ["pro"] };
    expect((await postVoucher(req({ ...base, discount_type: "percent", discount_value: 101 }))).status).toBe(400);
    expect((await postVoucher(req({ ...base, code: "A B!" }))).status).toBe(400);
    expect((await postVoucher(req({ ...base, applicable_items: [] }))).status).toBe(400);
    expect((await postVoucher(req({ ...base, discount_value: 0 }))).status).toBe(400);
    auth.admin = false;
    expect((await postVoucher(req(base))).status).toBe(403);
    expect(db.upserts).toHaveLength(0);
  });

  it("mematikan dan menghidupkan voucher", async () => {
    expect((await patchVoucher(req({ code: "hemat10", is_active: false }, "PATCH"))).status).toBe(200);
    expect(db.updates[0]).toMatchObject({ table: "vouchers", patch: { is_active: false }, eq: ["code", "HEMAT10"] });
    auth.admin = "anon";
    expect((await patchVoucher(req({ code: "HEMAT10", is_active: true }, "PATCH"))).status).toBe(401);
  });
});

describe("/api/checkout/quote memakai harga dan voucher dari database", () => {
  const quote = async (code?: string, item = "pro") => {
    const res = await postQuote(req({ item_type: item, payment_method: "qris", voucher_code: code }));
    return { status: res.status, body: (await res.json()) as { quote: { grossAmount: number; discountAmount: number; baseAmount: number; voucherRejectionReason: string | null } } };
  };

  it("harga baru dari app_settings langsung dipakai", async () => {
    db.tables.app_settings = [{ key: "pricing", value: { ...DEFAULT_PRICE_TABLE, PRO_IDR: 120_000 } }];
    const { body } = await quote();
    expect(body.quote.baseAmount).toBe(120_000);
    expect(body.quote.grossAmount).toBe(120_000);
  });

  it("voucher valid memotong harga; kode tidak ada / mati / kedaluwarsa / habis / salah paket ditolak dengan alasan", async () => {
    db.tables.vouchers = [voucher()];
    expect((await quote("HEMAT10")).body.quote.discountAmount).toBe(9_900);

    const cases: Array<[Row, RegExp]> = [
      [{ is_active: false }, /tidak aktif/],
      [{ expires_at: "2020-01-01T00:00:00Z" }, /berakhir/],
      [{ max_uses: 3, used_count: 3 }, /habis/],
      [{ applicable_items: ["lite"] }, /tidak berlaku/],
    ];
    for (const [over, re] of cases) {
      db.tables.vouchers = [voucher(over)];
      const { body } = await quote("HEMAT10");
      expect(body.quote.discountAmount).toBe(0);
      expect(body.quote.voucherRejectionReason).toMatch(re);
    }
    db.tables.vouchers = [];
    const nf = await quote("NOPE");
    expect(nf.body.quote.discountAmount).toBe(0);
    expect(nf.body.quote.voucherRejectionReason).toMatch(/tidak ditemukan/);
  });

  it("diskon tidak pernah membuat total di bawah Rp1.000", async () => {
    db.tables.vouchers = [voucher({ discount_type: "fixed", discount_value: 500_000 })];
    expect((await quote("HEMAT10")).body.quote.grossAmount).toBe(1_000);
  });
});

describe("/api/checkout/create menolak voucher yang tidak berlaku sebelum membuat tagihan", () => {
  it("422 VOUCHER_REJECTED untuk voucher mati, tanpa menulis transaksi", async () => {
    db.tables.vouchers = [voucher({ is_active: false, applicable_items: ["quota_10"] })];
    const res = await postCreate(req({ item_type: "quota_10", payment_method: "qris", voucher_code: "HEMAT10" }));
    expect(res.status).toBe(422);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe("VOUCHER_REJECTED");
    expect(db.upserts.filter((u) => u.table === "transactions")).toHaveLength(0);
  });

  it("kode yang tidak ada juga ditolak", async () => {
    const res = await postCreate(req({ item_type: "quota_10", payment_method: "qris", voucher_code: "NOPE" }));
    expect(res.status).toBe(422);
  });
});
