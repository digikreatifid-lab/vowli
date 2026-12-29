import type { NextConfig } from "next";

const r2PublicUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [];

if (r2PublicUrl) {
  try {
    const parsed = new URL(r2PublicUrl);
    remotePatterns.push({
      protocol: parsed.protocol === "http:" ? "http" : "https",
      hostname: parsed.hostname,
      port: parsed.port,
      pathname: "/**",
    });
  } catch {
    // Abaikan URL tidak valid pada waktu build awal
  }
}

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/**
 * Content-Security-Policy: hanya mengizinkan sumber yang memang dipakai Vowli.
 * - Supabase (auth & data), Cloudflare R2 (unggah langsung + media publik)
 * - YouTube (musik latar & video galeri), Meta Pixel (halaman pemasaran)
 * - frame-src 'self': demo undangan (/tema/demo) di dalam halaman depan
 * 'unsafe-inline' pada script masih dibutuhkan oleh skrip inline Next.js; lapisan
 * ini tetap memblokir skrip dari domain lain, plugin, <base> palsu, dan form ke domain lain.
 */
function buildContentSecurityPolicy(): string {
  const isDev = process.env.NODE_ENV !== "production";
  const supabase = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const supabaseWs = supabase ? supabase.replace(/^http/, "ws") : null;
  const media = originOf(r2PublicUrl);

  const list = (...items: Array<string | null | false>) =>
    items.filter((x): x is string => Boolean(x)).join(" ");

  const directives: Record<string, string> = {
    "default-src": "'self'",
    "script-src": list(
      "'self'",
      "'unsafe-inline'",
      isDev && "'unsafe-eval'",
      "https://www.youtube.com",
      "https://s.ytimg.com",
      "https://connect.facebook.net",
    ),
    "style-src": "'self' 'unsafe-inline'",
    "img-src": list(
      "'self'",
      "data:",
      "blob:",
      media,
      "https://*.r2.dev",
      "https://i.ytimg.com",
      "https://*.ytimg.com",
      "https://www.facebook.com",
    ),
    "media-src": list("'self'", "blob:", "data:", media, "https://*.r2.dev"),
    "font-src": "'self' data:",
    "connect-src": list(
      "'self'",
      supabase,
      supabaseWs,
      media,
      "https://*.r2.cloudflarestorage.com",
      "https://www.youtube.com",
      "https://connect.facebook.net",
      "https://www.facebook.com",
      isDev && "ws:",
      isDev && "http://localhost:*",
    ),
    "frame-src": "'self' https://www.youtube.com https://www.youtube-nocookie.com",
    "worker-src": "'self' blob:",
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
    "frame-ancestors": "'self'",
  };

  const policy = Object.entries(directives).map(([k, v]) => `${k} ${v}`);
  if (!isDev) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Content-Security-Policy", value: buildContentSecurityPolicy() },
        ],
      },
      {
        // Respons API berisi data pribadi: jangan pernah disimpan cache (browser/Cloudflare).
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      },
      {
        source: "/preview/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      },
      {
        source: "/(dashboard|builder|reseller|admin|scan)/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
