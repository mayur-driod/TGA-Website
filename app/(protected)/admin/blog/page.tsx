import { redirect } from "next/navigation"

import BlogAdminList, { type AdminBlogPost } from "@/components/blog/BlogAdminList"
import { getBlogEditor } from "@/lib/blog-auth"
import { db } from "@/lib/db"

export default async function AdminBlogPage() {
  const editor = await getBlogEditor()
  if (!editor) redirect("/sign-in?error=unauthorized")

  const posts = await db.blogPost.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      category: true,
      isPublished: true,
      updatedAt: true,
      publishedAt: true,
      author: { select: { name: true } },
    },
  })

  const editorPosts: AdminBlogPost[] = posts.map((post) => ({
    ...post,
    updatedAt: post.updatedAt.toISOString(),
    publishedAt: post.publishedAt?.toISOString() ?? null,
  }))

  return <BlogAdminList posts={editorPosts} />
}
