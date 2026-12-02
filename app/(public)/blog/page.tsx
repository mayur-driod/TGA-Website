import type { Metadata } from "next"

import BlogListing from "@/components/blog/BlogListing"
import { getPublishedBlogPosts } from "@/lib/blog-data"
import { estimateReadingTime } from "@/lib/blog-utils"

export const metadata: Metadata = {
  title: "Journal",
  description: "Field notes, ideas, and stories from The Green Alliance community.",
}

export default async function BlogPage() {
  const posts = await getPublishedBlogPosts()
  const cards = posts.map((post) => ({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    imageUrl: post.imageUrl,
    category: post.category,
    tags: post.tags,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    readingTimeMinutes: estimateReadingTime(post.content),
    author: { name: post.author.name, image: post.author.image },
  }))

  return (
    <main>
      <BlogListing posts={cards} />
    </main>
  )
}
