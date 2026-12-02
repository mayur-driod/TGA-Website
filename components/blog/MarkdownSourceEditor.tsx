"use client"

import { useRef, type ChangeEvent, type RefObject } from "react"
import type { ReactNode } from "react"

const MARKDOWN_TOKEN_PATTERN =
  /(!\[[^\]\n]*\]\([^)\n]+\)|\[[^\]\n]+\]\([^)\n]+\)|^#{1,3}(?=\s)|^>\s?|^(?:[-*+]|\d+\.)\s+|`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/gm

type Props = {
  value: string
  onChange: (value: string) => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
  label: string
  placeholder: string
}

function renderHighlightedText(value: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let tokenIndex = 0

  for (const match of value.matchAll(MARKDOWN_TOKEN_PATTERN)) {
    const start = match.index ?? 0
    const token = match[0]
    if (start > lastIndex) nodes.push(value.slice(lastIndex, start))

    let color = "text-primary/80"
    if (token.startsWith("![")) color = "text-blog-markdown-image"
    else if (token.startsWith("[")) color = "text-blog-markdown-link"
    else if (token.startsWith("`")) color = "rounded bg-secondary text-secondary-foreground"
    else if (token.startsWith(">")) color = "text-muted-foreground"

    nodes.push(<span key={`token-${tokenIndex++}`} className={color}>{token}</span>)
    lastIndex = start + token.length
  }

  if (lastIndex < value.length) nodes.push(value.slice(lastIndex))
  return nodes
}

export default function MarkdownSourceEditor({ value, onChange, textareaRef, label, placeholder }: Props) {
  const highlightRef = useRef<HTMLPreElement>(null)

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange(event.target.value)
  }

  return (
    <div className="relative min-h-[520px] overflow-hidden">
      <pre
        ref={highlightRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-0 min-h-[520px] overflow-auto whitespace-pre-wrap break-words px-5 py-5 font-mono text-sm leading-7 text-foreground sm:px-8"
      >
        {value ? renderHighlightedText(value) : <span className="text-muted-foreground/60">{placeholder}</span>}
        {"\n"}
      </pre>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onScroll={(event) => {
          if (highlightRef.current) {
            highlightRef.current.scrollTop = event.currentTarget.scrollTop
            highlightRef.current.scrollLeft = event.currentTarget.scrollLeft
          }
        }}
        maxLength={80_000}
        aria-label={label}
        spellCheck={false}
        className="relative block min-h-[520px] w-full resize-none overflow-auto whitespace-pre-wrap break-words bg-transparent px-5 py-5 font-mono text-sm leading-7 text-transparent caret-foreground outline-none selection:bg-primary/25 selection:text-transparent placeholder:text-transparent sm:px-8"
        placeholder={placeholder}
      />
    </div>
  )
}
