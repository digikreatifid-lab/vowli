import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { verifyDodoSignature } from "@/lib/payments/dodo";

describe("Dodo webhook signature", () => {
  const key = crypto.randomBytes(24);
  const secret = `whsec_${key.toString("base64")}`;
  const body = JSON.stringify({ type: "payment.succeeded" });
  const ts = String(Math.floor(Date.now() / 1000));
  const sign = (id: string, t: string, b: string) =>
    "v1," + crypto.createHmac("sha256", key).update(`${id}.${t}.${b}`).digest("base64");

  it("menerima tanda tangan valid, termasuk dua tanda tangan", () => {
    const h = { id: "msg_1", timestamp: ts, signature: `v1,AAAA ${sign("msg_1", ts, body)}` };
    expect(verifyDodoSignature(body, h, secret)).toBe(true);
  });
  it("menolak body diubah, timestamp lama, atau secret salah", () => {
    const sig = sign("msg_1", ts, body);
    expect(verifyDodoSignature(body + " ", { id: "msg_1", timestamp: ts, signature: sig }, secret)).toBe(false);
    const old = String(Number(ts) - 4000);
    expect(verifyDodoSignature(body, { id: "msg_1", timestamp: old, signature: sign("msg_1", old, body) }, secret)).toBe(false);
    expect(verifyDodoSignature(body, { id: "msg_1", timestamp: ts, signature: sig }, "whsec_" + Buffer.from("x").toString("base64"))).toBe(false);
  });
});
