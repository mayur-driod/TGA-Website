import { NextResponse } from "next/server"
import { Prisma } from "@prisma/client"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { isSameOriginRequest } from "@/lib/csrf"
import { Permissions } from "@/lib/permissions"

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(_request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canManageEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const source = await db.event.findUnique({ where: { id } })
  if (!source) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }

  const baseSlug = `${source.slug}-copy`.slice(0, 120)
  let slug = baseSlug
  let suffix = 2
  while (await db.event.findUnique({ where: { slug }, select: { id: true } })) {
    const tail = `-${suffix}`
    slug = `${baseSlug.slice(0, 120 - tail.length)}${tail}`
    suffix += 1
  }

  try {
    const event = await db.event.create({
      data: {
        slug,
        title: `${source.title} (Copy)`.slice(0, 120),
        description: source.description,
        longDescription: source.longDescription,
        startAt: source.startAt,
        endAt: source.endAt,
        venue: source.venue,
        onlineUrl: source.onlineUrl,
        category: source.category,
        capacity: source.capacity,
        coverImageUrl: source.coverImageUrl,
        tags: source.tags,
        visibility: source.visibility,
        status: "DRAFT",
        registrationOpensAt: null,
        registrationClosesAt: null,
        confirmationMessage: source.confirmationMessage,
        waitlistEnabled: source.waitlistEnabled,
        customQuestions: source.customQuestions as Prisma.InputJsonValue,
        isFeatured: false,
        createdById: session.user.id,
      },
      select: { id: true, slug: true, title: true },
    })
    return NextResponse.json({ event }, { status: 201 })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Another event was created with this slug. Please retry." }, { status: 409 })
    }
    throw error
  }
}
