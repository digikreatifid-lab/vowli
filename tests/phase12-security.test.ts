import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/http/safeNextPath";

describe("safeNextPath", () => {
  it("menerima path internal", () => {
    expect(safeNextPath("/builder/abc?tab=2")).toBe("/builder/abc?tab=2");
  });
  it("menolak open redirect", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "evil.com", "/\r\nx", "javascript:alert(1)"]) {
      expect(safeNextPath(bad)).toBe("/dashboard");
    }
  });
  it("memakai fallback bila kosong", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("", "/x")).toBe("/x");
  });
});
