// Path: src/lib/legal-markdown.ts

/**
 * A small markdown reader for the published legal documents (Terms of Service, Privacy Policy).
 * It understands only what those documents use: `#` and `##` headings, paragraphs, bullet and
 * numbered lists, pipe tables, **bold**, [links](url), plain email addresses and the
 * hostello.pk/terms, /privacy and /contact addresses. Anything else is shown as plain text.
 */

export interface LegalDocumentSource {
  /** Date of the last change to the text, as YYYY-MM-DD. */
  updated: string;
  /** The document as markdown, exported from the doc it is written in. */
  markdown: string;
}

export type InlineNode =
  | { type: "text"; text: string }
  | { type: "bold"; children: InlineNode[] }
  | { type: "link"; href: string; text: string };

export type LegalBlock =
  | { type: "heading"; level: 1 | 2; id: string; text: string }
  | { type: "paragraph"; content: InlineNode[] }
  | { type: "list"; ordered: boolean; items: InlineNode[][] }
  | { type: "table"; header: InlineNode[][] | null; rows: InlineNode[][][] };

const HEADING = /^(#{1,2}) +(.+?) *$/;
const BULLET = /^- +(.*)$/;
const ORDERED = /^\d+\. +(.*)$/;
const TABLE_ROW = /^\|.*\|$/;
const TABLE_SEPARATOR = /^\|(?: *:?-{3,}:? *\|)+$/;

const INLINE =
  /\*\*(?<bold>.+?)\*\*|\[(?<label>[^\]]+)\]\((?<url>[^)\s]+)\)|(?<email>[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})|(?<site>hostello\.pk\/(?:terms|privacy|contact)\b)/g;

/** Section headings that start with a number ("15. Your information") get a stable `section-15` id. */
export function legalHeadingId(text: string): string {
  const numbered = /^(\d+)\.\s/.exec(text);
  if (numbered) return `section-${numbered[1]}`;
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Own-site addresses become in-app paths. Only http(s), mailto and in-app paths are kept. */
function safeHref(url: string): string | null {
  const own = /^https?:\/\/(?:www\.)?hostello\.pk(\/\S*)?$/i.exec(url);
  if (own) return own[1] ?? "/";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (/^(?:https?:\/\/|mailto:)/i.test(url)) return url;
  return null;
}

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let last = 0;

  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push({ type: "text", text: text.slice(last, start) });

    const { bold, label, url, email, site } = match.groups ?? {};
    if (bold !== undefined) {
      nodes.push({ type: "bold", children: parseInline(bold) });
    } else if (label !== undefined && url !== undefined) {
      const href = safeHref(url);
      nodes.push(href ? { type: "link", href, text: label } : { type: "text", text: label });
    } else if (email !== undefined) {
      nodes.push({ type: "link", href: `mailto:${email}`, text: email });
    } else if (site !== undefined) {
      nodes.push({ type: "link", href: `/${site.slice("hostello.pk/".length)}`, text: site });
    }
    last = start + match[0].length;
  }

  if (last < text.length) nodes.push({ type: "text", text: text.slice(last) });
  return nodes;
}

function splitRow(line: string): string[] {
  const inner = line.replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";

  for (let i = 0; i < inner.length; i += 1) {
    const char = inner[i];
    if (char === "\\" && inner[i + 1] === "|") {
      current += "|";
      i += 1;
    } else if (char === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function startsBlock(line: string): boolean {
  return HEADING.test(line) || BULLET.test(line) || ORDERED.test(line) || TABLE_ROW.test(line);
}

export function parseLegalMarkdown(source: string): LegalBlock[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n").map((line) => line.trimEnd());
  const blocks: LegalBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      const text = heading[2];
      blocks.push({
        type: "heading",
        level: heading[1].length === 1 ? 1 : 2,
        id: legalHeadingId(text),
        text,
      });
      i += 1;
      continue;
    }

    if (BULLET.test(line) || ORDERED.test(line)) {
      const ordered = ORDERED.test(line);
      const marker = ordered ? ORDERED : BULLET;
      const items: InlineNode[][] = [];
      for (let m = marker.exec(lines[i] ?? ""); m; m = marker.exec(lines[i] ?? "")) {
        items.push(parseInline(m[1]));
        i += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    if (TABLE_ROW.test(line)) {
      const raw: string[] = [];
      while (i < lines.length && TABLE_ROW.test(lines[i])) {
        raw.push(lines[i]);
        i += 1;
      }
      const hasHeader = raw.length > 1 && TABLE_SEPARATOR.test(raw[1]);
      const toCells = (row: string) => splitRow(row).map(parseInline);
      blocks.push({
        type: "table",
        header: hasHeader ? toCells(raw[0]) : null,
        rows: raw.slice(hasHeader ? 2 : 0).map(toCells),
      });
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() !== "" && !startsBlock(lines[i])) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: "paragraph", content: parseInline(paragraph.join(" ")) });
  }

  return blocks;
}
