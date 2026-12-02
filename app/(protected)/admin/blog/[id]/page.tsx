import { notFound, redirect } from "next/navigation"

import BlogPostEditor, { type EditableBlogPost } from "@/components/blog/BlogPostEditor"
import { getBlogEditor } from "@/lib/blog-auth"
import { db } from "@/lib/db"

type Props = { params: Promise<{ id: string }> }

export default async function EditBlogPostPage({ params }: Props) {
  const editor = await getBlogEditor()
  if (!editor) redirect("/sign-in?error=unauthorized")

  const { id } = await params
  const post = await db.blogPost.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      imageUrl: true,
      category: true,
      tags: true,
      isPublished: true,
    },
  })
  if (!post) notFound()

  const editablePost: EditableBlogPost = post
  return <BlogPostEditor post={editablePost} />
}
