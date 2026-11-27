import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const state = {
  tx: null as Row | null,
  inserts: [] as Array<{ table: string; row: Row }>,
  rpcCalls: [] as Array<{ fn: string; args: Row }>,
};

function fakeAdminClient() {
  return {
    rpc: async (fn: string, args: Row) => {
      state.rpcCalls.push({ fn, args });
      return { data: { outcome: "activated" }, error: null };
    },
    from(table: string) {
      const q = {
        select: () => q,
        eq: () => q,
        maybeSingle: async () => ({ data: state.tx, error: null }),
        insert: async (row: Row) => {
          state.inserts.push({ table, row });
          return { error: null };
        },
      };
      return q;
    },
  };
}

vi.mock("@/lib/admin/requireAdmin", () => ({
  verifyAdminSession: async () => ({ ok: true, userId: "admin-1", adminClient: fakeAdminClient() }),
}));
vi.mock("@/lib/supabase/status", () => ({ isSupabaseConfigured: () => false }));

import { POST as confirmPaid } from "@/app/api/admin/transactions/confirm/route";
import { getClientIp, isCloudflareIp, normalizeIp } from "@/lib/http/clientIp";
import { dbErrorResponse } from "@/lib/http/dbError";
import { hitRateLimit, hitRateLimits, resetMemoryRateLimits } from "@/lib/http/rateLimit";
import { guardVoucherAttempt, VOUCHER_ATTEMPT_LIMITS } from "@/lib/payments/voucherGuard";
import { signR2PresignedPutUrlWithCreds } from "@/lib/r2";

const withHeaders = (headers: Record<string, string>) => new Request("https://vowli.art/api/x", { headers });

describe("IP pengunjung untuk rate limit", () => {
  it("memakai hop paling kanan, bukan nilai palsu di kiri X-Forwarded-For", () => {
    expect(getClientIp(withHeaders({ "x-forwarded-for": "1.1.1.1, 203.0.113.9" }))).toBe("203.0.113.9");
    expect(getClientIp(withHeaders({ "x-forwarded-for": "9.9.9.9" }))).toBe("9.9.9.9");
  });

  it("CF-Connecting-IP hanya dipercaya bila permintaan datang dari IP Cloudflare", () => {
    expect(
      getClientIp(withHeaders({ "x-forwarded-for": "198.51.100.7, 172.70.1.2", "cf-connecting-ip": "198.51.100.7" })),
    ).toBe("198.51.100.7");
    // Penyerang langsung ke server (bukan lewat Cloudflare) tidak bisa memilih IP sendiri.
    expect(
      getClientIp(withHeaders({ "x-forwarded-for": "203.0.113.50", "cf-connecting-ip": "10.0.0.1" })),
    ).toBe("203.0.113.50");
  });

  it("mengenali rentang IP Cloudflare v4/v6 dan menolak format aneh", () => {
    expect(isCloudflareIp("104.16.0.1")).toBe(true);
    expect(isCloudflareIp("2606:4700::1111")).toBe(true);
    expect(isCloudflareIp("::ffff:162.158.1.1")).toBe(true);
    expect(isCloudflareIp("8.8.8.8")).toBe(false);
    expect(normalizeIp("not-an-ip")).toBeNull();
    expect(normalizeIp("1.2.3.4:5678")).toBe("1.2.3.4");
    expect(getClientIp(withHeaders({}))).toBe("unknown");
  });
});

describe("rate limit bersama", () => {
  beforeEach(() => resetMemoryRateLimits());

  it("menolak setelah batas tercapai", async () => {
    for (let i = 0; i < 3; i++) expect(await hitRateLimit("t:a", 3, 60)).toBe(true);
    expect(await hitRateLimit("t:a", 3, 60)).toBe(false);
    expect(await hitRateLimit("t:b", 3, 60)).toBe(true);
  });

  it("hitRateLimits melaporkan jendela yang gagal", async () => {
    await hitRateLimits([{ key: "t:c", max: 1, windowSeconds: 600 }]);
    const r = await hitRateLimits([{ key: "t:c", max: 1, windowSeconds: 600 }]);
    expect(r).toEqual({ ok: false, retryAfterSeconds: 600 });
  });
});

describe("batas percobaan kode voucher", () => {
  beforeEach(() => resetMemoryRateLimits());

  it("memblokir tebakan berulang per akun", async () => {
    const request = withHeaders({ "x-forwarded-for": "203.0.113.20" });
    for (let i = 0; i < VOUCHER_ATTEMPT_LIMITS.perUser10Min; i++) {
      expect(await guardVoucherAttempt(request, "user-a")).toBeNull();
    }
    const blocked = await guardVoucherAttempt(request, "user-a");
    expect(blocked?.status).toBe(429);
    const json = (await blocked!.json()) as { error: { code: string } };
    expect(json.error.code).toBe("VOUCHER_RATE_LIMITED");
  });

  it("memblokir banyak akun dari satu IP", async () => {
    const request = withHeaders({ "x-forwarded-for": "203.0.113.21" });
    let blocked = 0;
    for (let i = 0; i < VOUCHER_ATTEMPT_LIMITS.perIp10Min + 5; i++) {
      if (await guardVoucherAttempt(request, `user-${i}`)) blocked++;
    }
    expect(blocked).toBe(5);
  });
});

describe("unggahan R2 terkunci ukuran", () => {
  const creds = {
    endpoint: "https://acc.r2.cloudflarestorage.com",
    bucket: "vowli-media",
    accessKeyId: "AKIAEXAMPLE",
    secretAccessKey: "secret",
    publicBaseUrl: "https://media.vowli.art",
  };

  it("ukuran file ikut ditandatangani, dan tanda tangan berubah bila ukuran berubah", () => {
    const now = new Date("2026-11-27T00:00:00Z");
    const a = signR2PresignedPutUrlWithCreds({ key: "k.webp", contentType: "image/webp", byteSize: 1000 }, creds, now);
    const b = signR2PresignedPutUrlWithCreds({ key: "k.webp", contentType: "image/webp", byteSize: 1001 }, creds, now);
    expect(a.uploadUrl).toContain("X-Amz-SignedHeaders=content-length%3Bcontent-type%3Bhost");
    expect(a.uploadUrl).not.toBe(b.uploadUrl);
  });

  it("bisa dimatikan lewat R2_ENFORCE_UPLOAD_SIZE=false", () => {
    process.env.R2_ENFORCE_UPLOAD_SIZE = "false";
    try {
      const s = signR2PresignedPutUrlWithCreds({ key: "k.webp", contentType: "image/webp", byteSize: 1000 }, creds);
      expect(s.uploadUrl).toContain("X-Amz-SignedHeaders=content-type%3Bhost");
    } finally {
      delete process.env.R2_ENFORCE_UPLOAD_SIZE;
    }
  });
});

describe("pesan error database tidak sampai ke browser", () => {
  it("mengirim pesan umum dan mencatat detail di log server", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = dbErrorResponse({
      code: "UPDATE_FAILED",
      message: "Gagal menyimpan perubahan. Coba lagi.",
      error: { message: 'permission denied for table invitations', code: "42501" },
    });
    const json = (await res.json()) as { error: { message: string } };
    expect(res.status).toBe(500);
    expect(json.error.message).not.toContain("invitations");
    expect(spy.mock.calls[0]?.[0]).toContain("permission denied");
    spy.mockRestore();
  });
});

describe("tandai lunas manual wajib cocok nominal", () => {
  const post = (body: unknown) =>
    confirmPaid(
      new Request("https://vowli.art/api/admin/transactions/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );

  beforeEach(() => {
    state.tx = { gateway_ref: "VWL-ABC123", gross_amount: 99_123, status: "pending" };
    state.inserts = [];
    state.rpcCalls = [];
  });

  it("menolak tanpa nominal", async () => {
    const res = await post({ gateway_ref: "VWL-ABC123" });
    expect(res.status).toBe(400);
    expect(state.rpcCalls).toHaveLength(0);
  });

  it("menolak nominal yang tidak sama (mis. lupa kode unik) dan mencatatnya", async () => {
    const res = await post({ gateway_ref: "VWL-ABC123", received_amount: 99_000 });
    expect(res.status).toBe(422);
    expect(state.rpcCalls).toHaveLength(0);
    expect(state.inserts[0]?.row.event_status).toBe("manual_amount_mismatch");
  });

  it("mengaktifkan bila nominal persis sama", async () => {
    const res = await post({ gateway_ref: "VWL-ABC123", received_amount: 99_123 });
    expect(res.status).toBe(200);
    expect(state.rpcCalls[0]).toEqual({
      fn: "process_paid_transaction",
      args: { p_gateway_ref: "VWL-ABC123", p_gross_amount: 99_123 },
    });
  });

  it("transaksi yang sudah lunas tidak diproses ulang", async () => {
    state.tx = { gateway_ref: "VWL-ABC123", gross_amount: 99_123, status: "paid" };
    const res = await post({ gateway_ref: "VWL-ABC123", received_amount: 1 });
    expect(res.status).toBe(200);
    expect(state.rpcCalls).toHaveLength(0);
  });
});

describe("batas ukuran body JSON", async () => {
  const { readJsonBody, BodyTooLargeError } = await import("@/lib/http/readJsonBody");
  it("membaca body normal", async () => {
    const r = new Request("https://x/api", { method: "POST", body: JSON.stringify({ a: [1, 2] }) });
    expect(await readJsonBody(r)).toEqual({ a: [1, 2] });
  });
  it("menolak body raksasa walau tanpa content-length", async () => {
    const big = JSON.stringify({ items: new Array(300_000).fill("x") });
    const stream = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(big));
        c.close();
      },
    });
    const r = new Request("https://x/api", { method: "POST", body: stream, duplex: "half" } as RequestInit);
    await expect(readJsonBody(r)).rejects.toBeInstanceOf(BodyTooLargeError);
  });
});
