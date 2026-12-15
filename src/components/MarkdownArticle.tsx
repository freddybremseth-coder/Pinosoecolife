import React from "react";
import styles from "./MarkdownArticle.module.css";

const editorialMoves: Record<string, string> = {
  "du-kjoper-rommet-rundt-huset": "/magasin/10000-m2-hva-gjor-du-med-plassen",
  "privatliv-er-den-nye-luksusen": "/magasin/10000-m2-hva-gjor-du-med-plassen",
  "fra-supermarked-til-egen-hage": "/selvforsynt-liv/dyrk-egen-mat",
  "ferske-egg-frukttraer-mer-selvberget-liv": "/selvforsynt-liv",
  "fra-blank-tomt-til-eget-landskap": "/selvforsynt-liv/planlegg-tomten",
  "regenerativt-jordbruk": "/selvforsynt-liv/regenerativt-jordbruk",
  "trygg-kjopsprosess": "/kjopsprosessen",
  "costa-blanca-nord": "/kjopsprosessen/kjope-tomt-i-spania",
  "10000-m2-i-praksis-for-du-bygger": "/kjopsprosessen/kjope-tomt-i-spania"
};
const areaSlugs = new Set(["pinoso","monovar","la-romana","hondon-dalene","hondon-de-las-nieves","aspe","novelda","monforte-del-cid","biar","villena","sax","jumilla","castalla","banyeres-de-mariola","busot"]);

function safeHref(href: string) {
  href = href.replace(/^https?:\/\/(?:www\.)?pinosoecolife\.com(?=\/)/i, "");
  const match = href.match(/^\/(magasin|artikler|boligartikler|guider|livet-i-innlandet)\/([^/?#]+)\/?([?#].*)?$/);
  if (match) {
    const [, prefix, slug, suffix = ""] = match;
    if (prefix === "livet-i-innlandet" && areaSlugs.has(slug)) return "/omrader/" + (slug === "hondon-dalene" ? "hondon-dalen" : slug) + suffix;
    if (prefix !== "livet-i-innlandet") {
      if (slug === "kjop-nybygg-i-spania") return null;
      return (Object.hasOwn(editorialMoves, slug) ? editorialMoves[slug] : "/magasin/" + slug) + suffix;
    }
  }
  // Never turn untrusted article text into javascript: or protocol-relative links.
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^https?:\/\/[^ \t\r\n]+$/i.test(href)) return href;
  return null;
}

function inlineMarkdown(text: string) {
  const parts: React.ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) parts.push(text.slice(lastIndex, index));

    if (match[1]) {
      parts.push(<strong key={index}>{match[1]}</strong>);
    } else {
      const href = safeHref(match[3]);
      parts.push(
        href ? (
          <a key={index} href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "nofollow noopener noreferrer" } : {})}>{match[2]}</a>
        ) : (
          <React.Fragment key={index}>{match[2]}</React.Fragment>
        ),
      );
    }
    lastIndex = index + match[0].length;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

// A row consisting only of article links and middle dots is navigation,
// not a paragraph containing visible Markdown syntax.
function getActionLinks(line: string) {
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  const matches = [...line.matchAll(pattern)];
  if (matches.length < 2) return null;
  const remainder = line.replace(pattern, "").replace(/[·|\s]/g, "");
  if (remainder) return null;

  const links = matches.map((match) => ({ text: match[1], href: safeHref(match[2]) }));
  return links.every((link) => link.href) ? links as { text: string; href: string }[] : null;
}

export default function MarkdownArticle({
  markdown,
  skipFirstH1 = false,
}: {
  markdown: string;
  skipFirstH1?: boolean;
}) {
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let firstH1Handled = false;

  const flushList = () => {
    if (!listItems.length) return;
    const items = listItems;
    listItems = [];
    blocks.push(
      <ul key={`list-${blocks.length}`}>
        {items.map((item, index) => (
          <li key={index}>{inlineMarkdown(item)}</li>
        ))}
      </ul>,
    );
  };

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*]\s+/, ""));
      continue;
    }

    flushList();

    if (line.startsWith("### ")) {
      blocks.push(<h3 key={blocks.length}>{inlineMarkdown(line.slice(4))}</h3>);
    } else if (line.startsWith("## ")) {
      blocks.push(<h2 key={blocks.length}>{inlineMarkdown(line.slice(3))}</h2>);
    } else if (line.startsWith("# ")) {
      if (skipFirstH1 && !firstH1Handled) {
        firstH1Handled = true;
        continue;
      }
      firstH1Handled = true;
      blocks.push(<h2 key={blocks.length}>{inlineMarkdown(line.slice(2))}</h2>);
    } else {
      const actionLinks = getActionLinks(line);
      if (actionLinks) {
        blocks.push(
          <nav className={styles.actionLinks} aria-label="Les videre" key={blocks.length}>
            {actionLinks.map((link) => (
              <a className={styles.actionLink} key={link.href} href={link.href} {...(link.href.startsWith("http") ? { target: "_blank", rel: "nofollow noopener noreferrer" } : {})}>{link.text} <span aria-hidden="true">↗</span></a>
            ))}
          </nav>,
        );
      } else {
        blocks.push(<p key={blocks.length}>{inlineMarkdown(line)}</p>);
      }
    }
  }

  flushList();

  return <div className={styles.prose}>{blocks}</div>;
}
