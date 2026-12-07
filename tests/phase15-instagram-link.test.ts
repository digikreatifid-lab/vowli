import { describe, expect, it } from "vitest";
import { resolveInstagram } from "@/lib/format";

describe("resolveInstagram", () => {
  it("menerima link, @username, dan username saja", () => {
    for (const v of ["https://www.instagram.com/citra.dimas/?igsh=abc", "instagram.com/citra.dimas", "@citra.dimas", "citra.dimas"]) {
      expect(resolveInstagram(v)).toEqual({ url: "https://www.instagram.com/citra.dimas/", handle: "citra.dimas" });
    }
  });
  it("menolak domain lain, tautan konten, dan isi kosong", () => {
    for (const v of ["", "https://evil.com/citra", "javascript:alert(1)", "instagram.com/p/xyz", "a b c"]) {
      expect(resolveInstagram(v)).toBeNull();
    }
  });
});
