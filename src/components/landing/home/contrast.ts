/** Hitungan kontras WCAG kecil, dipakai menurunkan warna halaman dari palet tema. */

type Rgb = readonly [number, number, number];

/** Buang kanal alfa: "#F5F7FCD9" menjadi "#F5F7FC". */
export function opaque(hex: string): string {
  return hex.slice(0, 7).toUpperCase();
}

function toRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** Campur `a` dengan `b`; amount 0 = a, 1 = b. */
export function mix(a: string, b: string, amount: number): string {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex([
    x[0] + (y[0] - x[0]) * amount,
    x[1] + (y[1] - x[1]) * amount,
    x[2] + (y[2] - x[2]) * amount,
  ]);
}

export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Geser `fg` ke hitam atau putih sampai kontrasnya terhadap semua latar mencapai `min`. */
export function readable(fg: string, backgrounds: ReadonlyArray<string>, min: number): string {
  const passes = (c: string) => backgrounds.every((bg) => contrast(c, bg) >= min);
  if (passes(fg)) return opaque(fg);
  const target = luminance(backgrounds[0] ?? "#FFFFFF") > 0.35 ? "#000000" : "#FFFFFF";
  for (let step = 0.06; step < 1; step += 0.06) {
    const next = mix(fg, target, step);
    if (passes(next)) return next;
  }
  return target;
}
