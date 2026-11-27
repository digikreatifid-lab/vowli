import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateGalleryCapacity, validateMp3File } from "@/lib/media/compress";
import {
  buildInvitationMediaKey,
  isAllowedInvitationMediaUrl,
  signR2PresignedPutUrlWithCreds,
} from "@/lib/r2";
import { getThemeDefinition, THEME_REGISTRY } from "@/themes/registry";

function listAllFilesRecursive(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listAllFilesRecursive(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

describe("Fase 2 — Kapasitas Galeri 15 Foto, Batas 5 MB MP3 & Presign R2", () => {
  it("menerima foto ke-15 dan menolak foto ke-16 (serta batch overflow)", () => {
    expect(validateGalleryCapacity({ existingCount: 14, incomingCount: 1 })).toEqual({
      ok: true,
    });

    const sixteenth = validateGalleryCapacity({ existingCount: 15, incomingCount: 1 });
    expect(sixteenth.ok).toBe(false);
    if (!sixteenth.ok) {
      expect(sixteenth.code).toBe("GALLERY_LIMIT_EXCEEDED");
    }

    const batchOverflow = validateGalleryCapacity({ existingCount: 12, incomingCount: 4 });
    expect(batchOverflow.ok).toBe(false);
    if (!batchOverflow.ok) {
      expect(batchOverflow.message).toContain("3 foto");
    }
  });

  it("menolak MP3 di atas 5 MB serta tipe non-MP3", () => {
    expect(
      validateMp3File({
        name: "canon.mp3",
        type: "audio/mpeg",
        size: 5 * 1024 * 1024,
      }),
    ).toEqual({ ok: true });

    const tooBig = validateMp3File({
      name: "oversize.mp3",
      type: "audio/mpeg",
      size: 5 * 1024 * 1024 + 1,
    });
    expect(tooBig).toEqual(
      expect.objectContaining({ ok: false, code: "MP3_TOO_LARGE" }),
    );

    const wrongType = validateMp3File({
      name: "video.mp4",
      type: "video/mp4",
      size: 1024 * 500,
    });
    expect(wrongType).toEqual(
      expect.objectContaining({ ok: false, code: "INVALID_AUDIO_TYPE" }),
    );
  });

  it("menghasilkan tanda tangan AWS SigV4 R2 deterministik & mengunci prefix undangan", () => {
    const key = buildInvitationMediaKey({
      invitationId: "inv-123",
      slot: "gallery",
      extension: "webp",
    });
    expect(key).toMatch(/^invitations\/inv-123\/gallery\/[0-9a-f-]{36}\.webp$/);

    const signed = signR2PresignedPutUrlWithCreds(
      {
        key: "invitations/inv-123/cover/sample.webp",
        contentType: "image/webp",
        byteSize: 185_000,
        expiresInSeconds: 180,
      },
      {
        endpoint: "https://acc123.r2.cloudflarestorage.com",
        bucket: "vowli-media",
        accessKeyId: "AKIAEXAMPLE123",
        secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
        publicBaseUrl: "https://media.vowli.art",
      },
      new Date("2026-11-24T12:00:00Z"),
    );

    expect(signed.publicUrl).toBe(
      "https://media.vowli.art/invitations/inv-123/cover/sample.webp",
    );
    expect(signed.uploadUrl).toContain("X-Amz-Algorithm=AWS4-HMAC-SHA256");
    expect(signed.uploadUrl).toContain("X-Amz-SignedHeaders=content-length%3Bcontent-type%3Bhost");
    expect(signed.uploadUrl).toMatch(/X-Amz-Signature=[0-9a-f]{64}$/);

    const prevEnv = process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL = "https://media.vowli.art";
    try {
      expect(
        isAllowedInvitationMediaUrl(
          "https://media.vowli.art/invitations/inv-123/cover/a.webp",
          "inv-123",
        ),
      ).toBe(true);
      expect(
        isAllowedInvitationMediaUrl(
          "https://media.vowli.art/invitations/other-inv/cover/a.webp",
          "inv-123",
        ),
      ).toBe(false);
      expect(
        isAllowedInvitationMediaUrl("https://evil.example.com/a.webp", "inv-123"),
      ).toBe(false);
    } finally {
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL = prevEnv;
    }
  });
});

describe("Fase 2 — Invarian Arsitektur R3F (frameloop=demand) & Isolasi Theme Engine", () => {
  it("memastikan kanvas R3F dimuat via next/dynamic (ssr: false) dengan frameloop='demand' dan tanpa setState di useFrame", () => {
    const stageSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/EnvelopeShowcaseStage.tsx"),
      "utf8",
    );
    expect(stageSrc).toContain("next/dynamic");
    expect(stageSrc).toContain("ssr: false");

    const canvasSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/EnvelopeShowcaseCanvas.tsx"),
      "utf8",
    );
    expect(canvasSrc).toContain('frameloop="demand"');
    expect(canvasSrc).toContain("PerformanceMonitor");

    const useFrameBlockMatch = /useFrame\([\s\S]*?\n  \}\);/.exec(canvasSrc);
    expect(useFrameBlockMatch).not.toBeNull();
    expect(useFrameBlockMatch?.[0] ?? "").not.toMatch(/(?<!\.)\bset[A-Z]\w*\s*\(/);
  });

  it("menjamin isolasi mutlak src/themes/ (tanpa impor R3F/Three, Builder, Supabase, R2, atau Payment)", () => {
    const themesDir = path.resolve(process.cwd(), "src/themes");
    const themeFiles = listAllFilesRecursive(themesDir).filter((f) =>
      /\.(ts|tsx)$/.test(f),
    );

    expect(themeFiles.length).toBeGreaterThanOrEqual(4);

    for (const file of themeFiles) {
      const code = fs.readFileSync(file, "utf8");
      expect(code).not.toMatch(/from\s+["']three["']/);
      expect(code).not.toMatch(/@react-three\/(fiber|drei)/);
      expect(code).not.toMatch(/@\/app\/builder/);
      expect(code).not.toMatch(/@\/lib\/(supabase|r2|payments)/);
    }

    const builderSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/builder/[id]/StudioBuilderClient.tsx"),
      "utf8",
    );
    expect(builderSrc).toContain("@/themes/registry");
    expect(builderSrc).not.toContain("@/themes/jardin-ivoire");
    expect(builderSrc).not.toContain("@/themes/blue-moon");
  });

  it("mendaftarkan tema Lite dan Pro 3D dengan fallback aman di Theme Registry", () => {
    for (const id of ["jardin-ivoire", "serenade-lotus", "sylvan-mist", "lumiere-royale"]) {
      expect(THEME_REGISTRY[id]?.minTier).toBe("lite");
    }
    expect(THEME_REGISTRY["blue-moon"]?.minTier).toBe("pro");
    expect(getThemeDefinition("tema-tidak-dikenal").id).toBe("jardin-ivoire");
  });
});
