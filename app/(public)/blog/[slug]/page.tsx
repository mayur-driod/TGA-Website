import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Clock3, Leaf } from "lucide-react"

import { MarkdownRenderer, getMarkdownHeadings } from "@/components/blog/markdown"
import ReadingProgress from "@/components/blog/ReadingProgress"
import SharePostButton from "@/components/blog/SharePostButton"
import BlogCard from "@/components/cards/BlogCard"
import { getPublishedBlogPost, getPublishedBlogPosts } from "@/lib/blog-data"
import { estimateReadingTime } from "@/lib/blog-utils"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) return { title: "Story not found" }

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      images: post.imageUrl ? [{ url: post.imageUrl }] : undefined,
    },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) notFound()

  const relatedPosts = await getPublishedBlogPosts()
  const headings = getMarkdownHeadings(post.content)
  const related = relatedPosts
    .filter((candidate) => candidate.id !== post.id)
    .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
    .slice(0, 3)
  const readTime = estimateReadingTime(post.content)

  return (
    <main className="pb-20">
      <ReadingProgress />
      <div className="mx-auto max-w-7xl px-5 pt-8 sm:px-8 lg:px-12">
        <Link href="/blog" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-primary">
          <ArrowLeft className="size-4" aria-hidden />
          Back to the journal
        </Link>
      </div>

      <header className="mx-auto max-w-4xl px-5 pb-10 pt-12 text-center sm:px-8 sm:pt-16">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {post.category ? (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {post.category}
            </span>
          ) : null}
          {post.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground">
              {tag}
            </span>
          ))}
        </div>
        <h1 className="mt-7 font-heading text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-foreground sm:text-5xl lg:text-6xl">
          {post.title}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">{post.excerpt}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{post.author.name || "TGA Editorial Team"}</span>
          <span className="hidden size-1 rounded-full bg-border sm:block" aria-hidden />
          <time dateTime={post.publishedAt?.toISOString()}>
            {post.publishedAt
              ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(post.publishedAt)
              : "Recently published"}
          </time>
          <span className="hidden size-1 rounded-full bg-border sm:block" aria-hidden />
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4" aria-hidden />{readTime} min read</span>
        </div>
      </header>

      {post.imageUrl ? (
        <div className="relative mx-auto mb-14 aspect-[1.8] w-[calc(100%-2.5rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-border/60 bg-muted sm:w-[calc(100%-4rem)]">
          <Image
            src={post.imageUrl}
            alt=""
            fill
            priority
            sizes="(max-width: 768px) 100vw, 1152px"
            className="object-cover"
          />
        </div>
      ) : (
        <div className="mx-auto mb-14 flex aspect-[2.4] max-h-80 w-[calc(100%-2.5rem)] max-w-6xl items-center justify-center overflow-hidden rounded-[2rem] border border-primary/10 bg-[radial-gradient(circle_at_70%_30%,var(--color-accent),transparent_35%),linear-gradient(135deg,var(--color-secondary),var(--color-muted))]">
          <Leaf className="size-12 text-primary/45" aria-hidden />
        </div>
      )}

      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_250px] lg:px-12">
        <article className="mx-auto w-full max-w-[740px]">
          <MarkdownRenderer content={post.content} />
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">{tag}</span>
              ))}
            </div>
            <SharePostButton />
          </div>
        </article>

        {headings.length > 1 ? (
          <aside className="order-first lg:order-last">
            <nav aria-label="In this story" className="rounded-2xl border border-border/70 bg-card/70 p-5 lg:sticky lg:top-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">In this story</p>
              <ol className="mt-4 space-y-3">
                {headings.map((heading) => (
                  <li key={heading.id} className={heading.level > 1 ? "pl-3" : ""}>
                    <a href={`#${heading.id}`} className="text-sm leading-5 text-muted-foreground transition hover:text-primary">
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        ) : null}
      </div>

      {related.length ? (
        <section className="mx-auto mt-20 max-w-7xl border-t border-border/70 px-5 pt-12 sm:px-8 lg:px-12">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Keep exploring</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">More field notes</h2>
            </div>
            <Link href="/blog" className="text-sm font-medium text-primary hover:underline">All stories</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((candidate) => (
              <BlogCard
                key={candidate.id}
                post={{
                  slug: candidate.slug,
                  title: candidate.title,
                  excerpt: candidate.excerpt,
                  imageUrl: candidate.imageUrl,
                  category: candidate.category,
                  tags: candidate.tags,
                  publishedAt: candidate.publishedAt?.toISOString() ?? null,
                  readingTimeMinutes: estimateReadingTime(candidate.content),
                  author: { name: candidate.author.name, image: candidate.author.image },
                }}
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  )
}
