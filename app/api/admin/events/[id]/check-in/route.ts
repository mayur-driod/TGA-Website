import { NextResponse } from "next/server"
import { RegistrationStatus } from "@prisma/client"
import { z } from "zod"

import { auth } from "@/lib/auth"
import { isSameOriginRequest } from "@/lib/csrf"
import { db } from "@/lib/db"
import { EventRegistrationError, checkInRegistration } from "@/lib/events/registration"
import { Permissions } from "@/lib/permissions"

const requestSchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  registrationId: z.string().min(1).optional(),
}).strict().refine((value) => Number(Boolean(value.search)) + Number(Boolean(value.registrationId)) === 1)

type Context = { params: Promise<{ id: string }> }

async function getEventId(context: Context) {
  const session = await auth()
  if (!session?.user || !Permissions.canCheckInAttendees(session.user.role)) {
    return { error: NextResponse.json({ error: "Forbidden." }, { status: 403 }) }
  }
  const { id } = await context.params
  const event = await db.event.findUnique({ where: { id }, select: { id: true, capacity: true } })
  if (!event) {
    return { error: NextResponse.json({ error: "Event not found." }, { status: 404 }) }
  }
  return { event }
}

export async function GET(request: Request, context: Context) {
  const access = await getEventId(context)
  if (access.error) return access.error

  const eventId = access.event.id
  const [confirmed, checkedIn, waitlisted] = await Promise.all([
    db.eventRegistration.count({ where: { eventId, status: RegistrationStatus.CONFIRMED } }),
    db.eventRegistration.count({ where: { eventId, status: RegistrationStatus.CHECKED_IN } }),
    db.eventRegistration.count({ where: { eventId, status: RegistrationStatus.WAITLISTED } }),
  ])
  return NextResponse.json({
    counts: {
      registered: confirmed + checkedIn,
      confirmed,
      checkedIn,
      waitlisted,
      remaining: access.event.capacity === null ? null : Math.max(0, access.event.capacity - confirmed - checkedIn),
    },
  })
}

export async function POST(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const access = await getEventId(context)
  if (access.error) return access.error
  const body = await request.json().catch(() => null)
  const parsed = requestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide an attendee search or registration ID." }, { status: 400 })
  }

  try {
    if (parsed.data.search) {
      const registrations = await db.eventRegistration.findMany({
        where: {
          eventId: access.event.id,
          status: { in: [RegistrationStatus.CONFIRMED, RegistrationStatus.CHECKED_IN] },
          OR: [
            { email: { contains: parsed.data.search, mode: "insensitive" } },
            { name: { contains: parsed.data.search, mode: "insensitive" } },
          ],
        },
        select: { id: true, name: true, email: true, status: true, checkedInAt: true },
        orderBy: { name: "asc" },
        take: 10,
      })
      if (registrations.length === 0) {
        return NextResponse.json({ state: "not-found", message: "No attendees matched that search." })
      }
      if (registrations.length > 1) {
        return NextResponse.json({ state: "choose-attendee", registrations })
      }
      const registration = registrations[0]
      if (registration.status === RegistrationStatus.CHECKED_IN) {
        return NextResponse.json({ state: "already-checked-in", registration })
      }
      const checkedIn = await checkInRegistration(access.event.id, registration.id)
      return NextResponse.json({ state: "checked-in", registration: checkedIn })
    }

    if (parsed.data.registrationId) {
      const checkedIn = await checkInRegistration(access.event.id, parsed.data.registrationId)
      return NextResponse.json({ state: "checked-in", registration: checkedIn })
    }
    return NextResponse.json({ error: "Provide an attendee search or registration ID." }, { status: 400 })
  } catch (error) {
    if (error instanceof EventRegistrationError) {
      if (error.code === "already-checked-in" && parsed.data.registrationId) {
        const registration = await db.eventRegistration.findFirst({
          where: { id: parsed.data.registrationId, eventId: access.event.id },
          select: { id: true, name: true, email: true, checkedInAt: true },
        })
        if (registration) {
          return NextResponse.json({ state: "already-checked-in", registration })
        }
      }
      if (error.code === "already-cancelled") {
        return NextResponse.json({ state: "cancelled", message: "This registration was cancelled." }, { status: 409 })
      }
      if (error.code === "event-cancelled") {
        return NextResponse.json({ state: "cancelled", message: "This event has been cancelled." }, { status: 409 })
      }
      if (error.code === "registration-not-found") {
        return NextResponse.json({ state: "not-found", message: "Registration not found." }, { status: 404 })
      }
      if (error.code === "registration-not-confirmed") {
        return NextResponse.json({ state: "not-confirmed", message: "Only confirmed registrations can be checked in." }, { status: 409 })
      }
      return NextResponse.json({ state: "error", message: "Unable to check in this registration." }, { status: 409 })
    }
    throw error
  }
}
