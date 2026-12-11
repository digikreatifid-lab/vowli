import { getPublicOrigin } from "@/lib/http/publicOrigin";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

interface CookieEntry {
  name: string;
  value: string;
  options: CookieOptions;
}

const PROTECTED_PREFIXES = ["/dashboard", "/builder", "/reseller", "/admin"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

// Tolak body API yang jelas terlalu besar sebelum menyentuh route mana pun.
const MAX_API_BODY_BYTES = 2 * 1024 * 1024;

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
// Dipanggil server pihak ketiga (tanpa cookie login), jadi tidak dicek Origin-nya.
const ORIGIN_EXEMPT_PREFIXES = ["/api/webhooks/", "/api/cron/"];

function stripWww(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}

/**
 * Lapisan anti-CSRF: permintaan yang mengubah data ke /api/* dari browser wajib berasal
 * dari situs Vowli sendiri. Browser selalu mengirim header Origin pada POST/PATCH/DELETE;
 * bila Origin ada dan bukan domain Vowli, permintaan ditolak.
 */
function isForeignOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  if (origin === "null") return true;
  let originHost: string;
  try {
    originHost = stripWww(new URL(origin).host);
  } catch {
    return true;
  }
  const allowed = new Set<string>();
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  if (host) allowed.add(stripWww(host));
  allowed.add(stripWww(request.nextUrl.host));
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      allowed.add(stripWww(new URL(configured).host));
    } catch {
      /* abaikan */
    }
  }
  return !allowed.has(originHost);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/api/") &&
    !SAFE_METHODS.has(request.method) &&
    !ORIGIN_EXEMPT_PREFIXES.some((p) => pathname.startsWith(p)) &&
    isForeignOrigin(request)
  ) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN_ORIGIN", message: "Permintaan ditolak." } },
      { status: 403 },
    );
  }

  if (request.nextUrl.pathname.startsWith("/api/")) {
    const declared = Number(request.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_API_BODY_BYTES) {
      return NextResponse.json(
        { error: { code: "PAYLOAD_TOO_LARGE", message: "Data yang dikirim terlalu besar." } },
        { status: 413 },
      );
    }
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieEntry[]) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({
          request,
        });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(request.nextUrl.pathname)) {
    const loginUrl = new URL("/login", getPublicOrigin(request));
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp3)$).*)",
  ],
};
