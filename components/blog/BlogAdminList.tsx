"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpRight, FileText, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"

export type AdminBlogPost = {
  id: string
  slug: string
  title: string
  excerpt: string
  category: string | null
  isPublished: boolean
  updatedAt: string
  publishedAt: string | null
  author: { name: string | null }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value))
}

export default function BlogAdminList({ posts }: { posts: AdminBlogPost[] }) {
  const router = useRouter()
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState("")

  async function deletePost(post: AdminBlogPost) {
    if (!window.confirm(`Permanently delete “${post.title}”? This cannot be undone.`)) return

    setDeletingId(post.id)
    setError("")
    try {
      const response = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error || "Post could not be deleted.")
      router.refresh()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Post could not be deleted.")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Editorial workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">The journal</h1>
          <p className="mt-2 text-sm text-muted-foreground">Shape and publish stories for the TGA community.</p>
        </div>
        <Button asChild>
          <Link href="/admin/blog/new"><Plus aria-hidden />Write a story</Link>
        </Button>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card/80 p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Stories</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{posts.length}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card/80 p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Published</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{posts.filter((post) => post.isPublished).length}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card/80 p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Drafts</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{posts.filter((post) => !post.isPublished).length}</p>
        </div>
      </div>

      {error ? <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      {!posts.length ? (
        <div className="mt-6 rounded-3xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary/10 text-primary"><FileText className="size-5" aria-hidden /></span>
          <h2 className="mt-4 text-xl font-semibold text-foreground">Your journal starts here</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            Create a draft, add a few field photos, and preview your story before it goes live.
          </p>
          <Button asChild className="mt-5"><Link href="/admin/blog/new"><Plus aria-hidden />Create your first story</Link></Button>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-3xl border border-border/70 bg-card/90 shadow-sm">
          <div className="hidden grid-cols-[minmax(0,1fr)_120px_140px_128px] gap-4 bg-muted/50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid">
            <span>Story</span><span>Status</span><span>Last edited</span><span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-border/70">
            {posts.map((post) => (
              <li key={post.id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_120px_140px_128px] md:items-center md:gap-4">
                <div className="min-w-0">
                  <Link href={`/admin/blog/${post.id}`} className="group inline-flex max-w-full items-center gap-2 font-medium text-foreground hover:text-primary">
                    <span className="truncate">{post.title || "Untitled story"}</span>
                    <ArrowUpRight className="size-3.5 shrink-0 opacity-0 transition group-hover:opacity-100" aria-hidden />
                  </Link>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {post.category || "Uncategorized"} · {post.author.name || "TGA Editor"}
                  </p>
                </div>
                <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${
                  post.isPublished ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}>
                  {post.isPublished ? "Published" : "Draft"}
                </span>
                <span className="text-xs text-muted-foreground">Edited {formatDate(post.updatedAt)}</span>
                <div className="flex items-center gap-2 md:justify-end">
                  <Button asChild variant="outline" size="icon" aria-label={`Edit ${post.title}`}>
                    <Link href={`/admin/blog/${post.id}`}><Pencil aria-hidden /></Link>
                  </Button>
                  {post.isPublished ? (
                    <Button asChild variant="ghost" size="icon" aria-label={`View ${post.title}`}>
                      <Link href={`/blog/${post.slug}`} target="_blank"><ArrowUpRight aria-hidden /></Link>
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${post.title}`}
                    disabled={deletingId === post.id}
                    onClick={() => void deletePost(post)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    {deletingId === post.id ? <LoaderCircle className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
