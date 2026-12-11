import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls: { op: string; payload?: unknown; filters: Array<[string, unknown]> }[] = [];
let nextResult: { data: unknown; error: { code?: string } | null } = { data: null, error: null };

vi.mock("@/lib/supabase/status", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/http/rateLimit", () => ({ hitRateLimit: async () => true }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    const rec = { op: "", payload: undefined as unknown, filters: [] as Array<[string, unknown]> };
    calls.push(rec);
    const chain: Record<string, unknown> = {};
    const self = () => chain;
    chain.insert = (p: unknown) => ((rec.op = "insert"), (rec.payload = p), chain);
    chain.update = (p: unknown) => ((rec.op = "update"), (rec.payload = p), chain);
    chain.select = () => chain;
    chain.order = self;
    chain.limit = () => Promise.resolve(nextResult);
    chain.eq = (c: string, v: unknown) => (rec.filters.push([c, v]), chain);
    chain.single = () => Promise.resolve(nextResult);
    chain.maybeSingle = () => Promise.resolve(nextResult);
    return { from: () => chain };
  },
}));

const KEY = "z".repeat(40);
const req = (method: string, body?: unknown, key: string | null = KEY) =>
  new Request("http://localhost/api/agent/artikel", {
    method,
    headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const valid = { slug: "cara-membuat-undangan", lang: "id", title: "Cara Membuat Undangan Digital", content_md: "## Halo" };

beforeEach(() => {
  calls.length = 0;
  nextResult = { data: { id: "1", slug: "cara-membuat-undangan", title: "T", status: "draft" }, error: null };
  process.env.ZOEY_API_KEY = KEY;
});
afterEach(() => {
  delete process.env.ZOEY_API_KEY;
});

describe("Agent Zoey: endpoint draf artikel", () => {
  it("menolak tanpa kunci, kunci salah, dan saat ZOEY_API_KEY terlalu pendek atau kosong", async () => {
    const { POST, GET } = await import("@/app/api/agent/artikel/route");
    expect((await POST(req("POST", valid, null))).status).toBe(403);
    expect((await POST(req("POST", valid, "salah".repeat(10)))).status).toBe(403);
    expect((await GET(req("GET", undefined, null))).status).toBe(403);
    process.env.ZOEY_API_KEY = "pendek";
    expect((await POST(req("POST", valid, "pendek"))).status).toBe(403);
    delete process.env.ZOEY_API_KEY;
    expect((await POST(req("POST", valid, ""))).status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it("kunci agent lain (AGENT_API_KEY) tidak bisa dipakai di endpoint Zoey", async () => {
    process.env.AGENT_API_KEY = "a".repeat(40);
    const { POST } = await import("@/app/api/agent/artikel/route");
    expect((await POST(req("POST", valid, "a".repeat(40)))).status).toBe(403);
    delete process.env.AGENT_API_KEY;
  });

  it("POST selalu menyimpan sebagai draft tanpa published_at, walau diminta published", async () => {
    const { POST } = await import("@/app/api/agent/artikel/route");
    const res = await POST(req("POST", { ...valid, status: "published", published_at: "2026-01-01T00:00:00Z" }));
    expect(res.status).toBe(201);
    expect(calls[0]?.op).toBe("insert");
    expect(calls[0]?.payload).toMatchObject({ status: "draft", published_at: null, slug: "cara-membuat-undangan" });
  });

  it("POST memvalidasi data dan memetakan slug ganda ke 409", async () => {
    const { POST } = await import("@/app/api/agent/artikel/route");
    expect((await POST(req("POST", { ...valid, slug: "Slug Salah" }))).status).toBe(400);
    expect((await POST(req("POST", { ...valid, cover_url: "javascript:alert(1)" }))).status).toBe(400);
    nextResult = { data: null, error: { code: "23505" } };
    expect((await POST(req("POST", valid))).status).toBe(409);
  });

  it("PUT hanya mengubah artikel berstatus draft dan tidak bisa menerbitkan", async () => {
    const { PUT } = await import("@/app/api/agent/artikel/[slug]/route");
    const ctx = { params: Promise.resolve({ slug: "cara-membuat-undangan" }) };
    const res = await PUT(req("PUT", { ...valid, status: "published" }), ctx);
    expect(res.status).toBe(200);
    expect(calls[0]?.op).toBe("update");
    expect(calls[0]?.filters).toEqual(expect.arrayContaining([["slug", "cara-membuat-undangan"], ["status", "draft"]]));
    expect(calls[0]?.payload).not.toHaveProperty("status");
    expect(calls[0]?.payload).not.toHaveProperty("published_at");
    nextResult = { data: null, error: null };
    expect((await PUT(req("PUT", valid), ctx)).status).toBe(404);
    expect((await PUT(req("PUT", valid, null), ctx)).status).toBe(403);
    expect((await PUT(req("PUT", valid), { params: Promise.resolve({ slug: "Bad Slug" }) })).status).toBe(404);
  });

  it("presign menolak tanpa kunci dan jenis berkas selain gambar", async () => {
    const { POST } = await import("@/app/api/agent/artikel/presign/route");
    expect((await POST(req("POST", { content_type: "image/webp", byte_size: 1000 }, null))).status).toBe(403);
    const bad = await POST(req("POST", { content_type: "text/html", byte_size: 1000 }));
    expect([400, 503]).toContain(bad.status);
  });
});
