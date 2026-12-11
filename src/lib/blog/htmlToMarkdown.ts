/**
 * Mengubah HTML hasil salin (Gemini, ChatGPT, Google Docs, Word) menjadi Markdown
 * supaya judul, daftar, tabel, dan teks tebal tidak hilang saat ditempel di editor artikel.
 * Dipakai di browser (DOMParser). Tag yang tidak dikenal hanya diambil teksnya.
 */
function inline(node: Node): string {
  if (node.nodeType === 3) return (node.textContent ?? "").replace(/\s+/g, " ");
  if (node.nodeType !== 1) return "";
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const inner = Array.from(el.childNodes).map(inline).join("");
  if (tag === "br") return " ";
  if (tag === "strong" || tag === "b") return inner.trim() ? `**${inner.trim()}**` : "";
  if (tag === "em" || tag === "i") return inner.trim() ? `*${inner.trim()}*` : "";
  if (tag === "code") return `\`${inner}\``;
  if (tag === "a") {
    const href = el.getAttribute("href") ?? "";
    return /^(https?:|mailto:|\/)/i.test(href) && inner.trim() ? `[${inner.trim()}](${href})` : inner;
  }
  if (tag === "img") {
    const src = el.getAttribute("src") ?? "";
    return /^https:/i.test(src) ? `![${el.getAttribute("alt") ?? ""}](${src})` : "";
  }
  return inner;
}

function table(el: Element): string {
  const rows = Array.from(el.querySelectorAll("tr")).map((tr) =>
    Array.from(tr.children).map((c) => inline(c).replace(/\|/g, "/").trim()),
  );
  if (rows.length === 0) return "";
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => [...r, ...Array(width - r.length).fill("")];
  const line = (r: string[]) => `| ${pad(r).join(" | ")} |`;
  const [head, ...rest] = rows;
  return [line(head!), line(Array(width).fill("---")), ...rest.map(line)].join("\n");
}

function block(node: Node, out: string[]): void {
  if (node.nodeType === 3) {
    const t = (node.textContent ?? "").replace(/\s+/g, " ").trim();
    if (t) out.push(t);
    return;
  }
  if (node.nodeType !== 1) return;
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (["script", "style", "head"].includes(tag)) return;
  if (/^h[1-6]$/.test(tag)) {
    const level = Math.min(3, Number(tag[1]));
    const t = inline(el).trim();
    if (t) out.push(`${"#".repeat(level)} ${t.replace(/\*\*/g, "")}`);
    return;
  }
  if (tag === "p") {
    const t = inline(el).trim();
    if (t) out.push(t);
    return;
  }
  if (tag === "ul" || tag === "ol") {
    const items = Array.from(el.children)
      .filter((c) => c.tagName.toLowerCase() === "li")
      .map((li, n) => `${tag === "ol" ? `${n + 1}.` : "-"} ${inline(li).trim()}`);
    if (items.length) out.push(items.join("\n"));
    return;
  }
  if (tag === "table") {
    const t = table(el);
    if (t) out.push(t);
    return;
  }
  if (tag === "blockquote") {
    const t = inline(el).trim();
    if (t) out.push(`> ${t}`);
    return;
  }
  if (tag === "hr") {
    out.push("---");
    return;
  }
  const hasBlockChild = Array.from(el.children).some((c) =>
    /^(p|h[1-6]|ul|ol|table|blockquote|div|section|article|hr)$/i.test(c.tagName),
  );
  if (hasBlockChild || tag === "body") {
    Array.from(el.childNodes).forEach((c) => block(c, out));
  } else {
    const t = inline(el).trim();
    if (t) out.push(t);
  }
}

export function htmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: string[] = [];
  block(doc.body, out);
  return out.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}
