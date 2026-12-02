"use client"

import { useMemo, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { Search, Sprout } from "lucide-react"

import BlogCard, { type BlogCardPost } from "@/components/cards/BlogCard"
import { GlobeVisual } from "@/components/sections/HeroSection"

export default function BlogListing({ posts }: { posts: BlogCardPost[] }) {
  const shouldReduceMotion = useReducedMotion()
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
        <div className="relative mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center lg:gap-8 lg:px-12 lg:py-16">
          <div className="relative z-10 max-w-3xl">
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
          <div className="hidden h-88 lg:block" aria-hidden="true" />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-0 z-10 hidden origin-top flex-col items-center lg:flex lg:right-12"
            animate={shouldReduceMotion ? undefined : { rotate: [-7, 7] }}
            transition={{
              repeat: Number.POSITIVE_INFINITY,
              repeatType: "reverse",
              duration: 4.8,
              ease: "easeInOut",
            }}
          >
            <div className="h-8 w-px bg-gradient-to-b from-transparent via-primary/30 to-primary/50" />
            <div className="relative z-10 -mb-1 size-2 rounded-full border border-primary/35 bg-background shadow-sm" />
            <div className="-mt-1 w-64 sm:w-72 lg:w-80">
              <GlobeVisual shouldReduceMotion={!!shouldReduceMotion} compact />
            </div>
          </motion.div>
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
