import type { ReactNode } from "react";

/**
 * Renderer Markdown kecil yang aman: menghasilkan elemen React (tanpa menyisipkan HTML mentah),
 * sehingga HTML mentah di dalam artikel tidak pernah dijalankan. Dukungan: judul (#, ##, ###),
 * paragraf, **tebal**, *miring*, `kode`, tautan [teks](url), gambar ![alt](url), daftar - / 1.,
 * kutipan >, garis ---.
 */

/** Hanya tautan http(s), mailto, atau relatif ("/..."). Skema lain (javascript:, data:) ditolak. */
export function safeUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:" || u.protocol === "mailto:") return u.toString();
  } catch {
    /* tidak valid */
  }
  return null;
}

/** Gambar hanya boleh dari https atau jalur relatif. */
export function safeImageUrl(raw: string): string | null {
  const u = safeUrl(raw);
  if (!u) return null;
  if (u.startsWith("/") || u.startsWith("https://")) return u;
  return null;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${i++}`;
    if (m[2] !== undefined && m[3] !== undefined) {
      const src = safeImageUrl(m[3]);
      // eslint-disable-next-line @next/next/no-img-element
      out.push(src ? <img key={key} src={src} alt={m[2]} loading="lazy" className="my-4 rounded-xl max-w-full h-auto" /> : m[0]);
    } else if (m[4] !== undefined && m[5] !== undefined) {
      const href = safeUrl(m[5]);
      const external = href?.startsWith("http");
      out.push(
        href ? (
          <a
            key={key}
            href={href}
            className="underline underline-offset-2 text-[#7a5b1f] hover:text-black"
            {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
          >
            {m[4]}
          </a>
        ) : (
          m[4]
        ),
      );
    } else if (m[6] !== undefined) {
      out.push(<strong key={key}>{m[6]}</strong>);
    } else if (m[7] !== undefined) {
      out.push(<em key={key}>{m[7]}</em>);
    } else if (m[8] !== undefined) {
      out.push(
        <code key={key} className="px-1 py-0.5 rounded bg-black/5 text-[0.9em]">
          {m[8]}
        </code>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

function splitRow(line: string): string[] {
  let t = line.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|") && !t.endsWith("\\|")) t = t.slice(0, -1);
  return t.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
}

/** Tabel dimulai bila baris ini berisi "|" dan baris berikutnya adalah pemisah (---). */
function isTableStart(lines: string[], i: number): boolean {
  const head = lines[i] ?? "";
  const sep = lines[i + 1] ?? "";
  return head.includes("|") && TABLE_SEP_RE.test(sep) && sep.includes("-") && splitRow(head).length === splitRow(sep).length;
}

function alignOf(cell: string): "left" | "center" | "right" {
  const c = cell.trim();
  if (c.startsWith(":") && c.endsWith(":")) return "center";
  if (c.endsWith(":")) return "right";
  return "left";
}

export function renderMarkdown(md: string): ReactNode[] {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let k = 0;
  const isBlockStart = (l: string) => /^(#{1,3}\s|[-*]\s|\d+\.\s|>\s?|---+\s*$)/.test(l);

  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (!line.trim()) {
      i++;
      continue;
    }
    const key = `b${k++}`;
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1]!.length;
      const content = renderInline(h[2] ?? "", key);
      if (level === 1) blocks.push(<h2 key={key} className="mt-10 mb-3 text-2xl font-bold">{content}</h2>);
      else if (level === 2) blocks.push(<h2 key={key} className="mt-10 mb-3 text-2xl font-bold">{content}</h2>);
      else blocks.push(<h3 key={key} className="mt-8 mb-2 text-xl font-semibold">{content}</h3>);
      i++;
      continue;
    }
    if (isTableStart(lines, i)) {
      const head = splitRow(lines[i] ?? "");
      const aligns = splitRow(lines[i + 1] ?? "").map(alignOf);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim() && (lines[i] ?? "").includes("|")) {
        rows.push(splitRow(lines[i] ?? ""));
        i++;
      }
      const alignClass = (n: number) => (aligns[n] === "center" ? "text-center" : aligns[n] === "right" ? "text-right" : "text-left");
      blocks.push(
        <div key={key} className="my-6 overflow-x-auto rounded-xl border border-black/10">
          <table className="w-full min-w-[32rem] border-collapse text-[15px]">
            <thead className="bg-black/5">
              <tr>
                {head.map((c, n) => (
                  <th key={n} scope="col" className={`px-3 py-2 font-semibold ${alignClass(n)}`}>{renderInline(c, `${key}-h${n}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="border-t border-black/10 align-top">
                  {head.map((_, n) => (
                    <td key={n} className={`px-3 py-2 ${alignClass(n)}`}>{renderInline(r[n] ?? "", `${key}-${ri}-${n}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^---+\s*$/.test(line)) {
      blocks.push(<hr key={key} className="my-8 border-black/10" />);
      i++;
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i] ?? "")) {
        items.push(<li key={`${key}-${i}`}>{renderInline((lines[i] ?? "").replace(/^[-*]\s+/, ""), `${key}-${i}`)}</li>);
        i++;
      }
      blocks.push(<ul key={key} className="my-4 list-disc pl-6 space-y-1.5">{items}</ul>);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i] ?? "")) {
        items.push(<li key={`${key}-${i}`}>{renderInline((lines[i] ?? "").replace(/^\d+\.\s+/, ""), `${key}-${i}`)}</li>);
        i++;
      }
      blocks.push(<ol key={key} className="my-4 list-decimal pl-6 space-y-1.5">{items}</ol>);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? "")) {
        quote.push((lines[i] ?? "").replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote key={key} className="my-5 border-l-4 border-[#b79a5b] pl-4 italic text-black/70">
          {renderInline(quote.join(" "), key)}
        </blockquote>,
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && (lines[i] ?? "").trim() && !isBlockStart(lines[i] ?? "") && !isTableStart(lines, i)) {
      para.push(lines[i] ?? "");
      i++;
    }
    if (para.length === 0) {
      para.push(line);
      i++;
    }
    blocks.push(
      <p key={key} className="my-4 leading-relaxed">
        {renderInline(para.join(" "), key)}
      </p>,
    );
  }
  return blocks;
}

/** Perkiraan menit baca (200 kata per menit). */
export function readingMinutes(md: string): number {
  const words = md.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
