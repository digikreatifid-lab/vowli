/**
 * Menentukan IP asli pengunjung untuk rate limit, tanpa mudah dipalsukan.
 *
 * Header X-Forwarded-For bisa diisi bebas oleh penyerang di bagian KIRI. Proxy hosting
 * (LiteSpeed/Apache cPanel) menambahkan IP yang benar-benar terhubung di bagian KANAN.
 * Jadi yang dipercaya adalah entri paling kanan.
 *
 * Bila entri paling kanan itu IP Cloudflare (domain diproksi oranye), IP pengunjung asli
 * ada di header CF-Connecting-IP yang ditimpa Cloudflare, sehingga header itu dipakai.
 * CF-Connecting-IP TIDAK dipercaya bila permintaan tidak datang dari jaringan Cloudflare.
 */

// Sumber: https://www.cloudflare.com/ips-v4 dan https://www.cloudflare.com/ips-v6
const CLOUDFLARE_IPV4_CIDRS = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
];

const CLOUDFLARE_IPV6_CIDRS = [
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
];

function ipv4ToBigInt(ip: string): bigint | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n > 255) return null;
    value = (value << 8n) + BigInt(n);
  }
  return value;
}

function ipv6ToBigInt(ip: string): bigint | null {
  let addr = ip.toLowerCase();
  const zoneIdx = addr.indexOf("%");
  if (zoneIdx >= 0) addr = addr.slice(0, zoneIdx);
  if (!/^[0-9a-f:.]+$/.test(addr)) return null;

  // IPv4 tertanam di akhir (mis. ::ffff:1.2.3.4)
  const lastColon = addr.lastIndexOf(":");
  const tail = addr.slice(lastColon + 1);
  if (tail.includes(".")) {
    const v4 = ipv4ToBigInt(tail);
    if (v4 === null) return null;
    const hi = Number((v4 >> 16n) & 0xffffn).toString(16);
    const lo = Number(v4 & 0xffffn).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const halves = addr.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 && missing !== 0) return null;
  if (halves.length === 2 && missing < 1) return null;
  const groups = [...head, ...Array(Math.max(missing, 0)).fill("0"), ...rest];
  if (groups.length !== 8) return null;

  let value = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    value = (value << 16n) + BigInt(parseInt(g, 16));
  }
  return value;
}

function inCidr(value: bigint, bits: number, cidr: string, parse: (ip: string) => bigint | null): boolean {
  const [base = "", prefixStr = "0"] = cidr.split("/");
  const baseValue = parse(base);
  const prefix = Number(prefixStr);
  if (baseValue === null) return false;
  const shift = BigInt(bits - prefix);
  return value >> shift === baseValue >> shift;
}

export function normalizeIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let ip = raw.trim();
  if (!ip) return null;
  // "[2001:db8::1]:443" atau "1.2.3.4:5678"
  if (ip.startsWith("[")) {
    const end = ip.indexOf("]");
    if (end < 0) return null;
    ip = ip.slice(1, end);
  } else if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(ip)) {
    ip = ip.slice(0, ip.lastIndexOf(":"));
  }
  if (ipv4ToBigInt(ip) !== null) return ip;
  if (ip.includes(":") && ipv6ToBigInt(ip) !== null) return ip.toLowerCase();
  return null;
}

export function isCloudflareIp(ip: string): boolean {
  const v4 = ipv4ToBigInt(ip);
  if (v4 !== null) {
    return CLOUDFLARE_IPV4_CIDRS.some((c) => inCidr(v4, 32, c, ipv4ToBigInt));
  }
  const v6 = ipv6ToBigInt(ip);
  if (v6 !== null) {
    // ::ffff:a.b.c.d → periksa sebagai IPv4
    if (v6 >> 32n === 0xffffn) {
      return CLOUDFLARE_IPV4_CIDRS.some((c) => inCidr(v6 & 0xffffffffn, 32, c, ipv4ToBigInt));
    }
    return CLOUDFLARE_IPV6_CIDRS.some((c) => inCidr(v6, 128, c, ipv6ToBigInt));
  }
  return false;
}

/**
 * IP pengunjung yang dipakai untuk rate limit. Mengembalikan "unknown" bila tidak ada
 * informasi IP sama sekali (mis. dev lokal).
 */
export function getClientIp(request: Request): string {
  const forwarded = (request.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((p) => normalizeIp(p))
    .filter((p): p is string => Boolean(p));
  const realIp = normalizeIp(request.headers.get("x-real-ip"));

  // Hop terdekat yang dicatat proxy hosting.
  const nearestHop = forwarded[forwarded.length - 1] ?? realIp;

  if (nearestHop && isCloudflareIp(nearestHop)) {
    const cfIp = normalizeIp(request.headers.get("cf-connecting-ip"));
    if (cfIp) return cfIp;
    // Tanpa CF-Connecting-IP, ambil hop sebelum Cloudflare bila ada.
    const previousHop = forwarded[forwarded.length - 2];
    if (previousHop) return previousHop;
  }

  return nearestHop ?? "unknown";
}
