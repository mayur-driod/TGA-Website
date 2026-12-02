"use client"

import { useMemo, useState } from "react"
import { Search, Sprout } from "lucide-react"

import BlogCard, { type BlogCardPost } from "@/components/cards/BlogCard"

export default function BlogListing({ posts }: { posts: BlogCardPost[] }) {
  const [query, setQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All stories")

  const categories = useMemo(
    () => ["All stories", ...new Set(posts.map((post) => post.category).filter((value): value is string => Boolean(value)))],
    [posts],
  )

  const filteredPosts = useMemo(() => {
    const search = query.trim().toLowerCase()
    return posts.filter((post) => {
      const matchesCategory = selectedCategory === "All stories" || post.category === selectedCategory
      const matchesSearch =
        !search ||
        [post.title, post.excerpt, post.category ?? "", ...post.tags, post.author.name ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(search)
      return matchesCategory && matchesSearch
    })
  }, [posts, query, selectedCategory])

  const [featuredPost, ...remainingPosts] = filteredPosts

  return (
    <>
      <section className="relative overflow-hidden border-y border-border/60 bg-secondary/35">
        <div className="pointer-events-none absolute -right-20 -top-32 size-96 rounded-full border border-primary/10" />
        <div className="pointer-events-none absolute -right-5 -top-16 size-64 rounded-full border border-primary/10" />
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_auto] lg:items-end lg:px-12 lg:py-24">
          <div className="relative max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/70 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.17em] text-primary">
              <Sprout className="size-3.5" aria-hidden />
              The Green Alliance journal
            </p>
            <h1 className="mt-6 font-heading text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-foreground sm:text-6xl lg:text-7xl">
              Small observations.
              <br />
              <span className="font-normal italic text-primary">Larger change.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Field notes, ideas, and stories from people learning to care for the living world around us.
            </p>
          </div>
          <div className="relative flex items-center gap-3 text-sm text-muted-foreground lg:pb-2">
            <span className="grid size-11 place-items-center rounded-full border border-border bg-background text-primary">
              <Sprout className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-medium text-foreground">A living collection</span>
              <span>Stories from our campus and beyond</span>
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mb-9 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore the journal</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {posts.length} {posts.length === 1 ? "story" : "stories"} to discover
            </p>
          </div>
          {posts.length ? (
            <label className="relative block w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search stories, topics, people..."
                aria-label="Search stories"
                className="h-12 w-full rounded-full border border-border bg-card/80 pl-11 pr-5 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
              />
            </label>
          ) : null}
        </div>

        {categories.length > 1 ? (
          <div className="mb-9 flex gap-2 overflow-x-auto pb-2" aria-label="Filter stories by topic">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm transition ${
                  selectedCategory === category
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        ) : null}

        {!featuredPost ? (
          <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-20 text-center">
            <Sprout className="mx-auto size-9 text-primary/70" aria-hidden />
            <h2 className="mt-4 text-xl font-semibold text-foreground">No stories found</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              {posts.length ? "Try a different search or topic." : "We’re out in the field gathering the first stories. Check back soon."}
            </p>
            {query || selectedCategory !== "All stories" ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  setSelectedCategory("All stories")
                }}
                className="mt-5 text-sm font-medium text-primary underline underline-offset-4"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-6">
            <BlogCard post={featuredPost} featured />
            {remainingPosts.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {remainingPosts.map((post) => <BlogCard key={post.slug} post={post} />)}
              </div>
            ) : null}
          </div>
        )}
      </section>
    </>
  )
}
