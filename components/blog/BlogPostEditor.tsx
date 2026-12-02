"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Bold,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  LoaderCircle,
  Quote,
  Save,
  Send,
  X,
} from "lucide-react"

import { MarkdownRenderer } from "@/components/blog/markdown"
import MarkdownSourceEditor from "@/components/blog/MarkdownSourceEditor"
import { Button } from "@/components/ui/button"
import { slugifyBlogTitle } from "@/lib/blog-utils"

export type EditableBlogPost = {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  imageUrl: string | null
  category: string | null
  tags: string[]
  isPublished: boolean
}

const STARTER_CONTENT = `## Start with a moment

What did you notice, learn, or experience? Begin with the detail that stayed with you.

## What it means

Add context, observations, and the ideas you want readers to take away.

## Keep exploring

Close with a practical next step, question, or invitation for the community.`

type Props = { post?: EditableBlogPost }

export default function BlogPostEditor({ post }: Props) {
  const router = useRouter()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const inlineInputRef = useRef<HTMLInputElement>(null)
  const slugManuallyEdited = useRef(Boolean(post))
  const [title, setTitle] = useState(post?.title ?? "")
  const [slug, setSlug] = useState(post?.slug ?? "")
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "")
  const [content, setContent] = useState(post?.content ?? STARTER_CONTENT)
  const [imageUrl, setImageUrl] = useState(post?.imageUrl ?? null)
  const [category, setCategory] = useState(post?.category ?? "")
  const [tagsText, setTagsText] = useState(post?.tags.join(", ") ?? "")
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write")
  const [inlineAlt, setInlineAlt] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [uploading, setUploading] = useState<"cover" | "inline" | null>(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  function updateTitle(value: string) {
    setTitle(value)
    if (!slugManuallyEdited.current) setSlug(slugifyBlogTitle(value))
  }

  function insertAtCursor(before: string, after = "") {
    const textarea = textareaRef.current
    const start = textarea?.selectionStart ?? content.length
    const end = textarea?.selectionEnd ?? content.length
    const selected = content.slice(start, end)
    const replacement = `${before}${selected || "text"}${after}`
    const nextContent = `${content.slice(0, start)}${replacement}${content.slice(end)}`

    setContent(nextContent)
    window.requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(start + before.length, start + before.length + (selected || "text").length)
    })
  }

  async function uploadImage(file: File, kind: "cover" | "inline") {
    setError("")
    setNotice("")
    setUploading(kind)

    try {
      const base = slugifyBlogTitle(slug || title) || "field-notes"
      const publicId = `blog/${base}-${kind}-${Date.now()}`
      const formData = new FormData()
      formData.set("file", file)
      formData.set("publicId", publicId)
      formData.set("folder", "blog")

      const response = await fetch("/api/media/upload", { method: "POST", body: formData })
      const result = await response.json() as { success?: boolean; url?: string; error?: string }
      if (!response.ok || !result.success || !result.url) {
        throw new Error(result.error || "Could not upload this image.")
      }

      if (kind === "cover") {
        setImageUrl(result.url)
        setNotice("Cover image uploaded.")
      } else {
        const description = inlineAlt.trim() || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")
        const markdown = `\n\n![${description}](${result.url})\n\n`
        setContent((current) => `${current.trimEnd()}${markdown}`)
        setInlineAlt("")
        setNotice("Image added to your story.")
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload this image.")
    } finally {
      setUploading(null)
      if (coverInputRef.current) coverInputRef.current.value = ""
      if (inlineInputRef.current) inlineInputRef.current.value = ""
    }
  }

  async function savePost(isPublished: boolean) {
    setIsSaving(true)
    setError("")
    setNotice("")
    const payload = {
      title,
      slug,
      excerpt,
      content,
      imageUrl,
      category,
      tags: tagsText.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 8),
      isPublished,
    }

    try {
      const response = await fetch(post ? `/api/admin/blog/${post.id}` : "/api/admin/blog", {
        method: post ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error || "Your post could not be saved.")

      router.push("/admin/blog")
      router.refresh()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your post could not be saved.")
    } finally {
      setIsSaving(false)
    }
  }

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length
  const isBusy = isSaving || uploading !== null

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Editorial workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
            {post ? "Shape your story" : "Start a new story"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">A calm space to draft, refine, and share what matters.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/blog")}>
          <X aria-hidden />
          Close editor
        </Button>
      </div>

      {error ? <p role="alert" className="mb-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      {notice ? <p role="status" className="mb-5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">{notice}</p> : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section className="rounded-3xl border border-border/70 bg-card/90 p-5 shadow-sm sm:p-8">
            <label htmlFor="post-title" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Story title</label>
            <input
              id="post-title"
              value={title}
              onChange={(event) => updateTitle(event.target.value)}
              maxLength={140}
              placeholder="A title that makes someone curious..."
              className="mt-3 w-full border-0 bg-transparent p-0 text-3xl font-semibold leading-tight tracking-tight text-foreground outline-none placeholder:text-muted-foreground/50 sm:text-4xl"
            />
            <div className="mt-6 grid gap-4 border-t border-border/70 pt-5 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">URL slug</span>
                <span className="mt-2 flex items-center rounded-xl border border-border bg-background px-3 text-sm text-muted-foreground">
                  <span className="shrink-0">/blog/</span>
                  <input
                    value={slug}
                    onChange={(event) => {
                      slugManuallyEdited.current = true
                      setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                    }}
                    maxLength={120}
                    className="h-10 min-w-0 flex-1 bg-transparent px-1 text-foreground outline-none"
                    aria-label="URL slug"
                  />
                </span>
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Topic</span>
                <input
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  maxLength={40}
                  placeholder="Field notes, biodiversity..."
                  className="mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                />
              </label>
            </div>
          </section>

          <section className="rounded-3xl border border-border/70 bg-card/90 p-5 shadow-sm sm:p-8">
            <label htmlFor="post-excerpt" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Short introduction</label>
            <textarea
              id="post-excerpt"
              value={excerpt}
              onChange={(event) => setExcerpt(event.target.value)}
              maxLength={360}
              rows={3}
              placeholder="Give readers a thoughtful preview of the story..."
              className="mt-3 w-full resize-y rounded-xl border border-border bg-background p-4 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
            <p className="mt-2 text-right text-xs text-muted-foreground">{excerpt.length}/360</p>
          </section>

          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card/90 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-4 py-3 sm:px-6">
              <div className="inline-flex rounded-full bg-muted p-1" role="tablist" aria-label="Story editor view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "write"}
                  onClick={() => setActiveTab("write")}
                  className={`min-h-9 rounded-full px-4 text-sm font-medium ${activeTab === "write" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
                >
                  Write
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "preview"}
                  onClick={() => setActiveTab("preview")}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-medium ${activeTab === "preview" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
                >
                  <Eye className="size-4" aria-hidden />
                  Preview
                </button>
              </div>
              {activeTab === "write" ? (
                <div className="flex flex-wrap items-center gap-1">
                  <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Bold" title="Bold" onClick={() => insertAtCursor("**", "**")}><Bold aria-hidden /></Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Italic" title="Italic" onClick={() => insertAtCursor("*", "*")}><Italic aria-hidden /></Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Heading" title="Heading" onClick={() => insertAtCursor("\n## ")}><Heading2 aria-hidden /></Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Bullet list" title="Bullet list" onClick={() => insertAtCursor("\n- ")}><List aria-hidden /></Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Quote" title="Quote" onClick={() => insertAtCursor("\n> ")}><Quote aria-hidden /></Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Link" title="Link" onClick={() => insertAtCursor("[", "](https://)")}><Link2 aria-hidden /></Button>
                </div>
              ) : null}
            </div>
            {activeTab === "write" ? (
              <>
                <MarkdownSourceEditor
                  textareaRef={textareaRef}
                  value={content}
                  onChange={setContent}
                  label="Story content in Markdown"
                  placeholder="Tell your story..."
                />
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 py-3 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => inlineInputRef.current?.click()} disabled={isBusy}>
                      {uploading === "inline" ? <LoaderCircle className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />}
                      Add image
                    </Button>
                    <input
                      ref={inlineInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      aria-label="Upload an image into your story"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) void uploadImage(file, "inline")
                      }}
                    />
                    <input
                      value={inlineAlt}
                      onChange={(event) => setInlineAlt(event.target.value)}
                      placeholder="Image description (optional)"
                      aria-label="Image description"
                      className="h-8 w-44 rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{wordCount.toLocaleString()} words</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 text-xs leading-5 text-muted-foreground sm:px-6">
                  <p>Markdown supported: headings, links, emphasis, lists, quotes, and images. Uploaded images are added safely from your TGA media library.</p>
                  <div className="flex shrink-0 items-center gap-3" aria-label="Markdown color guide">
                    <span className="inline-flex items-center gap-1.5"><i aria-hidden="true" className="size-2.5 rounded-full bg-blog-markdown-link" />Links</span>
                    <span className="inline-flex items-center gap-1.5"><i aria-hidden="true" className="size-2.5 rounded-full bg-blog-markdown-image" />Images</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="min-h-[520px] px-5 py-6 sm:px-8">
                {content.trim() ? <MarkdownRenderer content={content} /> : <p className="text-sm text-muted-foreground">Your story preview will appear here as you write.</p>}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-6">
          <section className="rounded-3xl border border-border/70 bg-card/90 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground">Cover image</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">A landscape image gives your story a strong first impression.</p>
              </div>
              {imageUrl ? (
                <button type="button" onClick={() => setImageUrl(null)} aria-label="Remove cover image" className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="size-4" aria-hidden />
                </button>
              ) : null}
            </div>
            {imageUrl ? (
              <div className="relative mt-4 aspect-[1.55] overflow-hidden rounded-2xl bg-muted">
                <Image src={imageUrl} alt="Cover preview" fill sizes="320px" className="object-cover" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={isBusy}
                className="mt-4 flex aspect-[1.55] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 text-sm text-muted-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
              >
                {uploading === "cover" ? <LoaderCircle className="size-6 animate-spin" aria-hidden /> : <ImagePlus className="size-6" aria-hidden />}
                <span>{uploading === "cover" ? "Uploading..." : "Choose a cover image"}</span>
                <span className="text-xs">JPG, PNG, or WebP · up to 5 MB</span>
              </button>
            )}
            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Upload a cover image"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void uploadImage(file, "cover")
              }}
            />
            {imageUrl ? (
              <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => coverInputRef.current?.click()} disabled={isBusy}>
                Replace cover
              </Button>
            ) : null}
          </section>

          <section className="rounded-3xl border border-border/70 bg-card/90 p-5 shadow-sm">
            <label htmlFor="post-tags" className="font-semibold text-foreground">Story tags</label>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Add up to eight topics, separated by commas.</p>
            <input
              id="post-tags"
              value={tagsText}
              onChange={(event) => setTagsText(event.target.value)}
              placeholder="birding, campus, fieldwork"
              className="mt-3 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
          </section>

          <section className="rounded-3xl border border-primary/15 bg-primary/5 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Before you publish</p>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-muted-foreground">
              <li className={title.length >= 8 ? "text-primary" : ""}>{title.length >= 8 ? "✓" : "○"} A clear, specific title</li>
              <li className={excerpt.length >= 30 ? "text-primary" : ""}>{excerpt.length >= 30 ? "✓" : "○"} A useful story introduction</li>
              <li className={wordCount >= 40 ? "text-primary" : ""}>{wordCount >= 40 ? "✓" : "○"} At least 40 words of content</li>
            </ul>
            <p className="mt-3 border-t border-primary/10 pt-3 text-xs leading-5 text-muted-foreground">
              Drafts are visible only to authorized editors. Published stories become public immediately.
            </p>
          </section>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
            <Button type="button" variant="outline" onClick={() => void savePost(false)} disabled={isBusy}>
              {isSaving ? <LoaderCircle className="animate-spin" aria-hidden /> : <Save aria-hidden />}
              {post?.isPublished ? "Unpublish & save" : "Save draft"}
            </Button>
            <Button type="button" onClick={() => void savePost(true)} disabled={isBusy}>
              {isSaving ? <LoaderCircle className="animate-spin" aria-hidden /> : <Send aria-hidden />}
              {post?.isPublished ? "Update story" : "Publish story"}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
