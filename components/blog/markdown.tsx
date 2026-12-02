import Image from "next/image"
import type { ReactNode } from "react"

type MarkdownBlock =
  | { type: "heading"; level: number; id: string; text: string }
  | { type: "paragraph"; text: string }
  | { type: "quote"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "code"; language: string; text: string }
  | { type: "image"; src: string; alt: string; caption: string }
  | { type: "rule" }

const IMAGE_PATTERN = /^!\[([^\]]*)\]\((https:\/\/res\.cloudinary\.com\/[^)\s]+)(?:\s+"([^"]*)")?\)$/
const INLINE_PATTERN = /\[([^\]]+)\]\((\S+?)(?:\s+"([^"]*)")?\)|\*\*(.+?)\*\*|__(.+?)__|\*(.+?)\*|_(.+?)_|`([^`]+)`/g

function headingId(text: string, counts: Map<string, number>) {
  const base = text
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-") || "section"
  const count = counts.get(base) ?? 0
  counts.set(base, count + 1)
  return count ? `${base}-${count + 1}` : base
}

function isBlockStart(line: string) {
  return /^(#{1,3})\s+|^>\s?|^(?:[-*+]|\d+\.)\s+|^```|^---+\s*$/.test(line) || IMAGE_PATTERN.test(line)
}

export function parseMarkdown(content: string): MarkdownBlock[] {
  const lines = content.replace(/\r/g, "").split("\n")
  const blocks: MarkdownBlock[] = []
  const headingCounts = new Map<string, number>()

  for (let index = 0; index < lines.length;) {
    const line = lines[index]

    if (!line.trim()) {
      index += 1
      continue
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line)
    if (heading) {
      const text = heading[2].trim()
      blocks.push({ type: "heading", level: heading[1].length, id: headingId(text, headingCounts), text })
      index += 1
      continue
    }

    const image = IMAGE_PATTERN.exec(line)
    if (image) {
      blocks.push({ type: "image", alt: image[1], src: image[2], caption: image[3] || image[1] })
      index += 1
      continue
    }

    if (/^---+\s*$/.test(line)) {
      blocks.push({ type: "rule" })
      index += 1
      continue
    }

    const codeFence = /^```(\w*)\s*$/.exec(line)
    if (codeFence) {
      index += 1
      const codeLines: string[] = []
      while (index < lines.length && !/^```\s*$/.test(lines[index])) {
        codeLines.push(lines[index])
        index += 1
      }
      if (index < lines.length) index += 1
      blocks.push({ type: "code", language: codeFence[1], text: codeLines.join("\n") })
      continue
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = []
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^>\s?/, ""))
        index += 1
      }
      blocks.push({ type: "quote", text: quote.join(" ") })
      continue
    }

    const listMatch = /^(\d+\.|[-*+])\s+(.+)$/.exec(line)
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1])
      const items: string[] = []
      while (index < lines.length) {
        const item = /^(\d+\.|[-*+])\s+(.+)$/.exec(lines[index])
        if (!item || /^\d/.test(item[1]) !== ordered) break
        items.push(item[2])
        index += 1
      }
      blocks.push({ type: "list", ordered, items })
      continue
    }

    const paragraph: string[] = [line]
    index += 1
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
      paragraph.push(lines[index])
      index += 1
    }
    blocks.push({ type: "paragraph", text: paragraph.join(" ") })
  }

  return blocks
}

export function getMarkdownHeadings(content: string) {
  return parseMarkdown(content)
    .filter((block): block is Extract<MarkdownBlock, { type: "heading" }> => block.type === "heading")
    .map(({ id, level, text }) => ({ id, level, text: text.replace(/[`*_~]/g, "") }))
}

function safeHref(href: string) {
  if (href.startsWith("/") && !href.startsWith("//")) return href
  if (href.startsWith("#")) return href

  try {
    const url = new URL(href)
    return url.protocol === "https:" || url.protocol === "mailto:" ? url.href : null
  } catch {
    return null
  }
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let part = 0

  for (const match of text.matchAll(INLINE_PATTERN)) {
    const index = match.index ?? 0
    if (index > lastIndex) nodes.push(text.slice(lastIndex, index))

    const key = `${keyPrefix}-${part++}`
    if (match[1]) {
      const href = safeHref(match[2])
      nodes.push(href ? <a key={key} href={href} title={match[3]} className="font-medium text-blog-markdown-link underline decoration-blog-markdown-link/30 underline-offset-4 hover:decoration-blog-markdown-link">{match[1]}</a> : match[1])
    } else if (match[4] || match[5]) {
      nodes.push(<strong key={key}>{match[4] || match[5]}</strong>)
    } else if (match[6] || match[7]) {
      nodes.push(<em key={key}>{match[6] || match[7]}</em>)
    } else if (match[8]) {
      nodes.push(<code key={key} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">{match[8]}</code>)
    }

    lastIndex = index + match[0].length
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="blog-prose">
      {parseMarkdown(content).map((block, index) => {
        const key = `${block.type}-${index}`
        if (block.type === "heading") {
          const Heading = block.level === 1 ? "h2" : block.level === 2 ? "h3" : "h4"
          return <Heading key={key} id={block.id} className="scroll-mt-24">{renderInline(block.text, key)}</Heading>
        }
        if (block.type === "paragraph") return <p key={key}>{renderInline(block.text, key)}</p>
        if (block.type === "quote") return <blockquote key={key}>{renderInline(block.text, key)}</blockquote>
        if (block.type === "list") {
          const List = block.ordered ? "ol" : "ul"
          return <List key={key}>{block.items.map((item, itemIndex) => <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>)}</List>
        }
        if (block.type === "code") {
          return (
            <pre key={key} className="overflow-x-auto rounded-2xl border border-border bg-muted/70 p-5 text-sm leading-6">
              {block.language ? <span className="mb-3 block text-xs uppercase tracking-widest text-muted-foreground">{block.language}</span> : null}
              <code>{block.text}</code>
            </pre>
          )
        }
        if (block.type === "image") {
          return (
            <figure key={key} className="my-10">
              <Image src={block.src} alt={block.alt} width={1440} height={960} sizes="(max-width: 768px) 100vw, 760px" className="h-auto w-full rounded-3xl object-cover" />
              {block.caption ? <figcaption className="mt-3 text-center text-sm text-blog-markdown-image">{block.caption}</figcaption> : null}
            </figure>
          )
        }
        return <hr key={key} className="my-10 border-border" />
      })}
    </div>
  )
}
