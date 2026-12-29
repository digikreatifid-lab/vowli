/**
 * Logo Vowli terbaru: huruf V navy dengan cincin emas (PNG transparan di /public/brand).
 * Varian tone="dark" (V gading) untuk latar gelap.
 * Komponen presentasi murni — tanpa state, tanpa data server.
 */

type Tone = "light" | "dark";

const INK = { light: "#111827", dark: "#FAF8F4" } as const;

export function VowliMark({
  size = 32,
  tone = "light",
  title,
  className,
}: {
  size?: number;
  tone?: Tone;
  title?: string;
  className?: string;
}) {
  // Ukuran kecil (header, footer) memakai berkas ringan 6 KB, bukan PNG 512 px.
  const file = `/brand/vowli-mark${tone === "dark" ? "-light" : ""}${size <= 56 ? "-112.webp" : ".png"}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={file}
      width={size}
      height={size}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      className={className}
      decoding="async"
      draggable={false}
      style={{ width: size, height: size, objectFit: "contain" }}
    />
  );
}

export function VowliLogo({
  tone = "light",
  markSize = 28,
  className,
}: {
  tone?: Tone;
  markSize?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <VowliMark size={markSize} tone={tone} />
      <span
        className="font-editorial font-bold tracking-[0.14em]"
        style={{ color: INK[tone], fontSize: markSize * 0.68, lineHeight: 1 }}
      >
        VOWLI
      </span>
    </span>
  );
}
