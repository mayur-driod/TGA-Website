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

export async function GET() {
  const editor = await getBlogEditor()
  if (!editor) return NextResponse.json({ error: "forbidden" }, { status: 403 })

  const posts = await db.blogPost.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      imageUrl: true,
      category: true,
      tags: true,
      isPublished: true,
      publishedAt: true,
      createdAt: true,
      updatedAt: true,
      author: { select: { id: true, name: true, image: true } },
    },
  })

  return NextResponse.json({ posts })
}

export async function POST(request: Request) {
  const editor = await getBlogEditor()
  if (!editor) return NextResponse.json({ error: "forbidden" }, { status: 403 })

  const input = await readBlogRequestJson(request)
  if (input instanceof NextResponse) return input

  const parsed = blogPostSchema.safeParse(input)
  if (!parsed.success) {
    return NextResponse.json({ error: "Please review the post details.", details: parsed.error.flatten() }, { status: 400 })
  }

  const payload = parsed.data
  const publicationError = getBlogPublicationError(payload)
  if (publicationError) return NextResponse.json({ error: publicationError }, { status: 400 })

  const slug = payload.slug || slugifyBlogTitle(payload.title)
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: "Use a URL slug containing lowercase letters, numbers, and hyphens." }, { status: 400 })
  }

  try {
    const post = await db.blogPost.create({
      data: {
        ...payload,
        slug,
        publishedAt: payload.isPublished ? new Date() : null,
        authorId: editor.id,
      },
      include: { author: { select: { id: true, name: true, image: true } } },
    })
    revalidatePath("/blog")
    revalidatePath("/admin/blog")
    return NextResponse.json({ post }, { status: 201 })
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ error: "That URL slug is already in use. Choose another one." }, { status: 409 })
    }
    throw error
  }
}
