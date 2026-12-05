import Link from "next/link";
import type { BrowseAccountUser } from "@/components/auth/BrowseAccountMenu";
import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  parseLegalMarkdown,
  type InlineNode,
  type LegalBlock,
  type LegalDocumentSource,
} from "@/lib/legal-markdown";

const LINK_CLASS =
  "text-brand-dark underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function formatUpdated(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function Inline({ nodes }: { nodes: InlineNode[] }) {
  return (
    <>
      {nodes.map((node, index) => {
        if (node.type === "bold") {
          return (
            <strong key={index} className="font-semibold">
              <Inline nodes={node.children} />
            </strong>
          );
        }
        if (node.type === "link") {
          if (node.href.startsWith("/")) {
            return (
              <Link key={index} className={LINK_CLASS} href={node.href}>
                {node.text}
              </Link>
            );
          }
          return (
            <a
              key={index}
              className={LINK_CLASS}
              href={node.href}
              rel={node.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
            >
              {node.text}
            </a>
          );
        }
        return node.text;
      })}
    </>
  );
}

function Table({ block }: { block: Extract<LegalBlock, { type: "table" }> }) {
  const columns = block.header?.length ?? block.rows[0]?.length ?? 0;
  return (
    // A wide table scrolls sideways on a phone, so the scroll area must be reachable by keyboard.
    <div
      className="mt-4 overflow-x-auto rounded-xl border border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      tabIndex={0}
    >
      <table
        className={`w-full border-collapse text-left text-label ${columns > 2 ? "min-w-[34rem]" : ""}`}
      >
        {block.header ? (
          <thead>
            <tr>
              {block.header.map((cell, index) => (
                <th
                  key={index}
                  scope="col"
                  className="bg-surface-muted px-3 py-2 align-top font-semibold text-ink"
                >
                  <Inline nodes={cell} />
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`px-3 py-2 align-top text-ink ${
                    rowIndex > 0 || block.header ? "border-t border-line" : ""
                  }`}
                >
                  <Inline nodes={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <h2
          id={block.id}
          className="mb-0 mt-10 scroll-mt-20 text-headline font-bold text-ink"
        >
          {block.text}
        </h2>
      );
    case "paragraph":
      return (
        <p className="mb-0 mt-3 text-body text-ink">
          <Inline nodes={block.content} />
        </p>
      );
    case "list": {
      const ListTag = block.ordered ? "ol" : "ul";
      return (
        <ListTag
          className={`mb-0 mt-3 space-y-2 pl-6 text-body text-ink ${
            block.ordered ? "list-decimal" : "list-disc"
          }`}
        >
          {block.items.map((item, index) => (
            <li key={index}>
              <Inline nodes={item} />
            </li>
          ))}
        </ListTag>
      );
    }
    case "table":
      return <Table block={block} />;
  }
}

/** A published legal document (Terms, Privacy Policy) rendered from its markdown text. */
export function LegalDocumentPage({
  document,
  user = null,
}: {
  document: LegalDocumentSource;
  user?: BrowseAccountUser | null;
}) {
  const blocks = parseLegalMarkdown(document.markdown);
  const [first, ...rest] = blocks;
  const title = first?.type === "heading" && first.level === 1 ? first.text : "";
  const body = title ? rest : blocks;

  const firstSection = body.findIndex((block) => block.type === "heading");
  const intro = firstSection === -1 ? body : body.slice(0, firstSection);
  const sections = firstSection === -1 ? [] : body.slice(firstSection);
  const headings = sections.filter(
    (block): block is Extract<LegalBlock, { type: "heading" }> => block.type === "heading",
  );

  return (
    <div className="flex-1 bg-canvas">
      <SiteHeader hideOnMobile={false} user={user} />
      <main id="main-content" className="mx-auto max-w-[720px] px-4 pb-16 pt-6">
        <h1 className="m-0 text-display font-bold text-ink">{title}</h1>
        <p className="mb-0 mt-2 text-label text-muted">
          Last updated {formatUpdated(document.updated)}
        </p>

        {intro.map((block, index) => (
          <Block key={index} block={block} />
        ))}

        {headings.length > 2 ? (
          <nav
            aria-label="Contents"
            className="mt-8 rounded-xl border border-line bg-surface p-4"
          >
            <p className="m-0 text-label font-semibold text-ink">Contents</p>
            <ul className="mb-0 mt-3 grid list-none gap-x-6 gap-y-1 p-0 text-label sm:grid-cols-2">
              {headings.map((heading) => (
                <li key={heading.id}>
                  <a className={LINK_CLASS} href={`#${heading.id}`}>
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {sections.map((block, index) => (
          <Block key={index} block={block} />
        ))}
      </main>
    </div>
  );
}
