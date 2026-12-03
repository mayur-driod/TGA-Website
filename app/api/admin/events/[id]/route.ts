import { after, NextResponse } from "next/server"
import { Prisma } from "@prisma/client"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { isSameOriginRequest } from "@/lib/csrf"
import { sendEventNotice, sendPromotionEmail } from "@/lib/events/email"
import { parseEventInput } from "@/lib/events/input"
import { EventRegistrationError, updateEventDetails } from "@/lib/events/registration"
import { isRvuEmailAddress } from "@/lib/rvu-email"
import { Permissions } from "@/lib/permissions"

async function getManager() {
  const session = await auth()
  return session?.user && Permissions.canManageEvents(session.user.role) ? session : null
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getManager()
  if (!session) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const event = await db.event.findUnique({ where: { id } })
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }

  const registrants = await db.eventRegistration.findMany({
    where: { eventId: event.id },
    select: { email: true },
  })
  const nonRvuRegistrationCount = registrants.filter(({ email }) => !isRvuEmailAddress(email)).length
  return NextResponse.json({ event, nonRvuRegistrationCount })
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await getManager()
  if (!session) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const current = await db.event.findUnique({ where: { id } })
  if (!current) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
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

  const visibilityChangedToRvu = current.visibility !== "RVU_ONLY" && parsed.data.visibility === "RVU_ONLY"
  const nonRvuRegistrationCount = visibilityChangedToRvu
    ? (await db.eventRegistration.findMany({
        where: { eventId: current.id },
        select: { email: true },
      })).filter(({ email }) => !isRvuEmailAddress(email)).length
    : 0
  const eventDetailsChanged =
    current.startAt.getTime() !== parsed.data.startAt.getTime() ||
    current.endAt?.getTime() !== parsed.data.endAt?.getTime() ||
    current.venue !== parsed.data.venue ||
    current.onlineUrl !== parsed.data.onlineUrl
  const eventCancelled = current.status !== "CANCELLED" && parsed.data.status === "CANCELLED"

  try {
    const result = await updateEventDetails(id, parsed.data)
    if (result.promoted.length || eventDetailsChanged || eventCancelled) {
      after(async () => {
        const tasks = [
          ...result.promoted.map((registration) => sendPromotionEmail(registration.id)),
          ...(eventCancelled
            ? [sendEventNotice(id, "cancelled")]
            : eventDetailsChanged
              ? [sendEventNotice(id, "updated")]
              : []),
        ]
        const outcomes = await Promise.allSettled(tasks)
        outcomes.forEach((outcome) => {
          if (outcome.status === "rejected") {
            console.error("Failed to send an event update notification.", { eventId: id, error: outcome.reason })
          }
        })
      })
    }

    return NextResponse.json({
      event: result.event,
      warning: visibilityChangedToRvu && nonRvuRegistrationCount > 0
        ? `${nonRvuRegistrationCount} existing registration(s) use a non-RVU email. They were retained.`
        : null,
      nonRvuRegistrationCount,
    })
  } catch (error) {
    if (error instanceof EventRegistrationError && error.code === "capacity-below-confirmed") {
      return NextResponse.json({ error: "Capacity cannot be lower than the number of confirmed or checked-in attendees." }, { status: 409 })
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An event with this slug already exists." }, { status: 409 })
    }
    throw error
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canDeleteEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const result = await db.$transaction(async (transaction) => {
    const locked = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "events" WHERE "id" = ${id} FOR UPDATE
    `
    if (locked.length === 0) return { action: "missing" as const }

    const event = await transaction.event.findUnique({
      where: { id },
      include: { _count: { select: { registrations: true } } },
    })
    if (!event) return { action: "missing" as const }

    if (event._count.registrations > 0) {
      if (event.status !== "CANCELLED") {
        await transaction.event.update({ where: { id }, data: { status: "CANCELLED" } })
      }
      return { action: "cancelled" as const, shouldNotify: event.status !== "CANCELLED" }
    }

    await transaction.event.delete({ where: { id } })
    return { action: "deleted" as const }
  })

  if (result.action === "missing") {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }

  if (result.action === "cancelled") {
    if (result.shouldNotify) {
      after(async () => {
        try {
          await sendEventNotice(id, "cancelled")
        } catch (error) {
          console.error("Failed to send event cancellation notification.", { eventId: id, error })
        }
      })
    }
    return NextResponse.json({ cancelled: true })
  }

  return NextResponse.json({ deleted: true })
}
