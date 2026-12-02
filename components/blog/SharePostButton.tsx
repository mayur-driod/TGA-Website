"use client"

import { useState } from "react"
import { Check, Share2 } from "lucide-react"

export default function SharePostButton() {
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState("")

  async function sharePost() {
    setShareError("")
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url })
      } else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setShareError("Could not share this link. Please copy it from your browser.")
      }
    }
  }

  return (
    <button
      type="button"
      onClick={sharePost}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
      {copied ? "Link copied" : "Share story"}
      <span className="sr-only" aria-live="polite">{shareError}</span>
    </button>
  )
}
