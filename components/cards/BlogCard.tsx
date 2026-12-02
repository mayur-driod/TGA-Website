import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, Clock3 } from "lucide-react"

export type BlogCardPost = {
  slug: string
  title: string
  excerpt: string
  imageUrl: string | null
  category: string | null
  tags: string[]
  publishedAt: string | null
  readingTimeMinutes: number
  author: { name: string | null; image: string | null }
}

function formatDate(date: string | null) {
  if (!date) return "Recently published"

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date))
}

export default function BlogCard({ post, featured = false }: { post: BlogCardPost; featured?: boolean }) {
  return (
    <article
      className={`group overflow-hidden rounded-3xl border border-border/70 bg-card/90 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
        featured ? "md:grid md:grid-cols-[1.05fr_0.95fr]" : ""
      }`}
    >
      <Link
        href={`/blog/${post.slug}`}
        aria-label={`Read ${post.title}`}
        className={`relative block overflow-hidden bg-secondary/60 ${
          featured ? "aspect-[1.38] md:aspect-auto md:min-h-[400px]" : "aspect-[1.55]"
        }`}
      >
        {post.imageUrl ? (
          <Image
            src={post.imageUrl}
            alt=""
            fill
            sizes={featured ? "(max-width: 768px) 100vw, 55vw" : "(max-width: 768px) 100vw, 33vw"}
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,var(--color-accent),transparent_35%),linear-gradient(135deg,var(--color-secondary),var(--color-muted))]">
            <span className="absolute -bottom-12 -left-8 size-52 rounded-full border border-primary/15" />
            <span className="absolute -bottom-5 -left-1 size-36 rounded-full border border-primary/20" />
            <span className="absolute right-8 top-8 grid size-14 place-items-center rounded-full border border-primary/15 bg-background/50 text-primary">
              <span className="text-xl" aria-hidden>✳</span>
            </span>
          </div>
        )}
        <span className="absolute left-5 top-5 rounded-full border border-white/40 bg-background/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-sm backdrop-blur">
          {post.category || post.tags[0] || "Field notes"}
        </span>
      </Link>

      <div className={`flex flex-col ${featured ? "justify-center p-7 md:p-10 lg:p-12" : "p-5 sm:p-6"}`}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{formatDate(post.publishedAt)}</span>
          <span aria-hidden>·</span>
          <Clock3 className="size-3.5" aria-hidden />
          <span>{post.readingTimeMinutes} min read</span>
        </div>
        <h2 className={`mt-4 font-heading font-semibold leading-[1.12] tracking-tight text-foreground ${
          featured ? "text-3xl sm:text-4xl lg:text-[2.75rem]" : "text-xl sm:text-2xl"
        }`}>
          <Link href={`/blog/${post.slug}`} className="decoration-primary/40 underline-offset-4 group-hover:underline">
            {post.title}
          </Link>
        </h2>
        <p className={`mt-4 leading-7 text-muted-foreground ${featured ? "max-w-xl text-base" : "line-clamp-3 text-sm"}`}>
          {post.excerpt}
        </p>
        <div className="mt-7 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
          <span className="truncate text-sm font-medium text-foreground">
            {post.author.name || "TGA Editorial Team"}
          </span>
          <Link
            href={`/blog/${post.slug}`}
            aria-label={`Read ${post.title}`}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-border text-primary transition group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
          >
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  )
}
