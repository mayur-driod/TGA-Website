import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"

import { getBlogEditor } from "@/lib/blog-auth"
import { db } from "@/lib/db"
import { slugifyBlogTitle } from "@/lib/blog-utils"
import {
  blogPostSchema,
  getBlogPublicationError,
  isUniqueConstraintError,
  readBlogRequestJson,
} from "@/lib/blog-validation"

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: RouteContext) {
  const editor = await getBlogEditor()
  if (!editor) return NextResponse.json({ error: "forbidden" }, { status: 403 })

  const { id } = await context.params
  const input = await readBlogRequestJson(request)
  if (input instanceof NextResponse) return input

  const parsed = blogPostSchema.safeParse(input)
  if (!parsed.success) {
    return NextResponse.json({ error: "Please review the post details.", details: parsed.error.flatten() }, { status: 400 })
  }

  const payload = parsed.data
  const publicationError = getBlogPublicationError(payload)
  if (publicationError) return NextResponse.json({ error: publicationError }, { status: 400 })

  const current = await db.blogPost.findUnique({ where: { id }, select: { id: true, slug: true, publishedAt: true } })
  if (!current) return NextResponse.json({ error: "Post not found." }, { status: 404 })

  const slug = payload.slug || slugifyBlogTitle(payload.title)
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: "Use a URL slug containing lowercase letters, numbers, and hyphens." }, { status: 400 })
  }

  try {
    const post = await db.blogPost.update({
      where: { id },
      data: {
        ...payload,
        slug,
        publishedAt: payload.isPublished ? current.publishedAt ?? new Date() : null,
      },
      include: { author: { select: { id: true, name: true, image: true } } },
    })
    revalidatePath("/blog")
    revalidatePath(`/blog/${current.slug}`)
    revalidatePath(`/blog/${post.slug}`)
    revalidatePath("/admin/blog")
    return NextResponse.json({ post })
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ error: "That URL slug is already in use. Choose another one." }, { status: 409 })
    }
    throw error
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const editor = await getBlogEditor()
  if (!editor) return NextResponse.json({ error: "forbidden" }, { status: 403 })

  const { id } = await context.params
  const post = await db.blogPost.findUnique({ where: { id }, select: { id: true, slug: true } })
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 })

  await db.blogPost.delete({ where: { id } })
  revalidatePath("/blog")
  revalidatePath(`/blog/${post.slug}`)
  revalidatePath("/admin/blog")

  return NextResponse.json({ success: true })
}
