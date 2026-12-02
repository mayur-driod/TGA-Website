import "server-only"

import { db } from "@/lib/db"

const authorSelect = {
  id: true,
  name: true,
  image: true,
} as const

export async function getPublishedBlogPosts() {
  return db.blogPost.findMany({
    where: { isPublished: true },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: { author: { select: authorSelect } },
  })
}

export async function getPublishedBlogPost(slug: string) {
  return db.blogPost.findFirst({
    where: { slug, isPublished: true },
    include: { author: { select: authorSelect } },
  })
}
