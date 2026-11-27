/**
 * Logo Vowli (Design System v1.0): monogram V + lipatan amplop (Charcoal)
 * + cincin pernikahan (Champagne Gold) di puncak lipatan.
 * Komponen presentasi murni — tanpa state, tanpa data server.
 */

type Tone = "light" | "dark";

const INK = { light: "#111827", dark: "#FAF8F4" } as const;
const GOLD = "#B8965A";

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
  const ink = INK[tone];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
    >
      <g stroke={ink} strokeWidth={2.2} strokeLinejoin="miter" strokeMiterlimit={1.6} strokeLinecap="butt">
        {/* badan amplop, terbuka di atas (cincin) dan di bawah (ujung V) */}
        <path d="M18.5 13.5H7.5V36.5H18M30 36.5H40.5V13.5H29.5" />
        {/* lipatan tutup amplop = huruf V/M */}
        <path d="M7.5 13.5L24 28L40.5 13.5" />
        {/* kaki V turun ke ujung di bawah amplop */}
        <path d="M7.5 13.5L24 43L40.5 13.5" />
        {/* lipatan bawah dari sudut ke tengah */}
        <path d="M7.5 36.5L19 26M40.5 36.5L29 26" />
      </g>
      {/* cincin */}
      <circle cx={24} cy={12.5} r={3.6} stroke={GOLD} strokeWidth={2.2} />
      <path d="M21.6 6.6L22.8 5h2.4l1.2 1.6L24 8.6z" fill={GOLD} />
    </svg>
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
