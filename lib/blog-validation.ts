import "server-only"

import { NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { z } from "zod"

const imageUrlSchema = z.string().url().refine((value) => {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && url.hostname === "res.cloudinary.com"
  } catch {
    return false
  }
}, "Images must be uploaded to the approved Cloudinary account.")

export const blogPostSchema = z.object({
  title: z.string().trim().min(1).max(140),
  slug: z.string().trim().max(120).default(""),
  excerpt: z.string().trim().max(360).default(""),
  content: z.string().min(1).max(80_000),
  imageUrl: imageUrlSchema.nullable(),
  category: z.string().trim().max(40).transform((value) => value || null),
  tags: z.array(z.string().trim().min(1).max(32)).max(8),
  isPublished: z.boolean(),
}).strict()

export type BlogPostPayload = z.infer<typeof blogPostSchema>

export async function readBlogRequestJson(request: Request) {
  const raw = await request.text()

  if (raw.length > 200_000) {
    return NextResponse.json({ error: "The post is too large to save." }, { status: 413 })
  }

  try {
    return JSON.parse(raw) as unknown
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 })
    }
    throw error
  }
}

export function isUniqueConstraintError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
}

export function getBlogPublicationError(post: BlogPostPayload) {
  if (!post.isPublished) return null

  const wordCount = post.content.trim().split(/\s+/).filter(Boolean).length
  if (post.title.length < 8 || post.excerpt.length < 30 || wordCount < 40) {
    return "To publish, add a clear title, an excerpt of at least 30 characters, and at least 40 words of story content."
  }

  return null
}
