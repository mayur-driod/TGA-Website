import { NextResponse } from "next/server"
import { Prisma } from "@prisma/client"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { isSameOriginRequest } from "@/lib/csrf"
import { parseEventInput } from "@/lib/events/input"
import { Permissions } from "@/lib/permissions"

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canManageEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const rawBody = await request.text()
  if (rawBody.length > 120_000) {
    return NextResponse.json({ error: "The event form is too large." }, { status: 413 })
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "The event form must contain valid JSON." }, { status: 400 })
    }
    throw error
  }

  const parsed = parseEventInput(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 })
  }

  try {
    const event = await db.event.create({
      data: {
        ...parsed.data,
        createdById: session.user.id,
      },
      select: { id: true, slug: true, title: true },
    })
    return NextResponse.json({ event }, { status: 201 })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An event with this slug already exists." }, { status: 409 })
    }
    throw error
  }
}
