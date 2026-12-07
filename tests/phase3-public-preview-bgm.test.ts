import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GET as getRsvps, POST as postRsvp } from "@/app/api/rsvp/[slug]/route";
import {
  buildPreviewInvitationMetadata,
  buildPublicInvitationMetadata,
  getPreviewInvitationByToken,
  getPublicInvitationBySlug,
  LOCAL_DEMO_PREVIEW_TOKEN,
} from "@/lib/invitations/public";
import { createDefaultInvitationContent } from "@/lib/validators";
import { THEME_LIST } from "@/themes/registry";

describe("Fase 3 — SSR Dynamic Open Graph, Blokir Draft 404 & Preview 48 Jam Tanpa OG", () => {
  it("menghasilkan og:title, og:description (?to=), dan og:image pada undangan publik active", () => {
    const content = createDefaultInvitationContent();
    content.cover.photo_url = "https://media.vowli.art/invitations/inv-1/cover/hero.webp";

    const meta = buildPublicInvitationMetadata({
      invitation: {
        id: "inv-1",
        slug: "wulan-brian",
        theme_id: "blue-moon",
        tier: "pro",
        status: "active",
        is_whitelabel: false,
        has_qr_checkin: false,
        reseller_brand: null,
        content_json: content,
        published_at: "2026-11-24T08:00:00Z",
        expires_at: "2027-11-24T08:00:00Z",
      },
      guestTo: "Bapak Hendra & Keluarga",
      appBaseUrl: "https://vowli.art",
    });

    expect(meta.openGraph).toBeDefined();
    expect(meta.openGraph?.title).toBe("Undangan Pernikahan Wulan & Brian");
    expect(String(meta.openGraph?.description)).toContain("Kepada Yth. Bapak Hendra & Keluarga");
    const images = Array.isArray(meta.openGraph?.images) ? meta.openGraph.images : [];
    expect(images).toHaveLength(1);
    expect(images[0]).toEqual(
      expect.objectContaining({
        url: "https://media.vowli.art/invitations/inv-1/cover/hero.webp",
      }),
    );
  });

  it("menghapus openGraph & og:image sepenuhnya serta memasang noindex pada /preview/[slug]", () => {
    const previewMeta = buildPreviewInvitationMetadata("wulan-brian");
    expect(previewMeta.openGraph).toBeNull();
    expect(previewMeta.twitter).toBeNull();
    expect(previewMeta.robots).toEqual(
      expect.objectContaining({
        index: false,
        follow: false,
      }),
    );
  });

  it("mengembalikan null untuk draf pada /[slug] (memicu HTTP 404) dan memvalidasi token UUID 48 jam", async () => {
    const draftPublic = await getPublicInvitationBySlug("wulan-brian");
    expect(draftPublic.invitation).toBeNull();

    const activeShowcase = await getPublicInvitationBySlug("citra-dimas");
    expect(activeShowcase.invitation).not.toBeNull();
    expect(activeShowcase.invitation?.status).toBe("active");

    const missingToken = await getPreviewInvitationByToken("wulan-brian", undefined);
    expect(missingToken).toBeNull();

    const wrongToken = await getPreviewInvitationByToken(
      "wulan-brian",
      "11111111-1111-4111-8111-111111111111",
    );
    expect(wrongToken).toBeNull();

    const validPreview = await getPreviewInvitationByToken(
      "wulan-brian",
      LOCAL_DEMO_PREVIEW_TOKEN,
    );
    expect(validPreview).not.toBeNull();
    expect(validPreview?.status).toBe("draft");
  });
});

describe("Fase 3 — Payment Gate HTTP 403 & Rate Limit HTTP 429 pada /api/rsvp/[slug]", () => {
  it("menolak GET dan POST RSVP dengan HTTP 403 pada undangan draf", async () => {
    const getRes = await getRsvps(new Request("http://localhost/api/rsvp/wulan-brian"), {
      params: Promise.resolve({ slug: "wulan-brian" }),
    });
    expect(getRes.status).toBe(403);

    const postRes = await postRsvp(
      new Request("http://localhost/api/rsvp/wulan-brian", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "10.10.10.1",
        },
        body: JSON.stringify({
          guest_name: "Tamu Uji",
          attendance: "Hadir",
          pax: 2,
          message: "Selamat berbahagia!",
        }),
      }),
      { params: Promise.resolve({ slug: "wulan-brian" }) },
    );
    expect(postRes.status).toBe(403);
  });

  it("membatasi pengiriman RSVP maksimal 5 permintaan per menit per IP (HTTP 429)", async () => {
    const testIp = "203.0.113.77";

    for (let i = 1; i <= 5; i += 1) {
      const okRes = await postRsvp(
        new Request("http://localhost/api/rsvp/citra-dimas", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": testIp,
          },
          body: JSON.stringify({
            guest_name: `Tamu ${i}`,
            attendance: "Hadir",
            pax: 2,
            message: "Doa terbaik untuk mempelai.",
          }),
        }),
        { params: Promise.resolve({ slug: "citra-dimas" }) },
      );
      expect(okRes.status).toBe(201);
    }

    const sixthRes = await postRsvp(
      new Request("http://localhost/api/rsvp/citra-dimas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": testIp,
        },
        body: JSON.stringify({
          guest_name: "Tamu Spam 6",
          attendance: "Hadir",
          pax: 1,
          message: "Spam bertubi-tubi",
        }),
      }),
      { params: Promise.resolve({ slug: "citra-dimas" }) },
    );

    expect(sixthRes.status).toBe(429);
    expect(sixthRes.headers.get("Retry-After")).toBe("60");
  });
});

describe("Fase 3 — YouTube BGM 1px x 1px (iOS Safari) & Theme Registry 3 Tema", () => {
  it("memastikan host YouTube BGM kecil, hampir transparan, tetap di dalam layar, tanpa display:none dan dipicu di klik Buka Undangan", () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    const hostBlock = /\.vowli-yt-bgm-host\s*\{[\s\S]*?\}/.exec(css)?.[0] ?? "";
    expect(hostBlock).toContain("width: 160px");
    expect(hostBlock).toContain("height: 90px");
    expect(hostBlock).toContain("opacity: 0.01");
    expect(hostBlock).toContain("pointer-events: none");
    expect(hostBlock).not.toContain("display: none");
    expect(hostBlock).not.toContain("visibility: hidden");

    const bgmSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/themes/shared/useBgmPlayer.ts"),
      "utf8",
    );
    expect(bgmSrc).toContain("playVideo()");
    expect(bgmSrc).toContain("seekTo(");

    const canvasViewSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/themes/shared/CoutureThemeStage.tsx"),
      "utf8",
    );
    const openClickBlock =
      /function handleOpenCoverClick\(\) \{[\s\S]*?\n  \}/.exec(canvasViewSrc)?.[0] ?? "";
    expect(openClickBlock).toContain("startFromUserGesture()");
  });

  it("mendaftarkan koleksi tema kurasi dengan 3 tema utama di urutan teratas Theme Registry", () => {
    expect(THEME_LIST.map((t) => t.id)).toEqual([
      "moon-navy",
      "midnight-emerald",
      "seraphine",
      "jardin-ivoire",
      "serenade-lotus",
      "sylvan-mist",
      "lumiere-royale",
      "celestia-frost",
      "amethyst-dusk",
      "nocturne-royal",
      "borealis-vow",
      "blue-moon",
      "terra-relief",
      "autumn-mist",
      "zen-harmony",
      "keraton-kencana",
      "gigi-balang",
      "bundo-suntiang",
      "ulos-toba",
      "puri-kamboja",
      "siger-parahyangan",
      "songket-sriwijaya",
      "balla-kencana",
      "pinto-aceh",
      "siger-tapis",
      "monochrome-atelier",
      "sable-and-sand",
      "sage-and-shadow",
      "slate-and-silver",
      "mauve-noir",
      "noir-and-petal",
    ]);
    expect(THEME_LIST.filter((t) => t.supports3d).length).toBeGreaterThanOrEqual(6);
  });
});
