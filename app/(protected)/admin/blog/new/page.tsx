import { redirect } from "next/navigation"

import BlogPostEditor from "@/components/blog/BlogPostEditor"
import { getBlogEditor } from "@/lib/blog-auth"

export default async function NewBlogPostPage() {
  const editor = await getBlogEditor()
  if (!editor) redirect("/sign-in?error=unauthorized")

  return <BlogPostEditor />
}
