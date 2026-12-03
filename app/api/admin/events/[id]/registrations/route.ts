import { after, NextResponse } from "next/server"
import { z } from "zod"
import { Prisma, RegistrationStatus } from "@prisma/client"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { isSameOriginRequest } from "@/lib/csrf"
import { sendRegistrationEmail } from "@/lib/events/email"
import { EventRegistrationError, registerForEvent } from "@/lib/events/registration"
import { validateRegistrationAnswers } from "@/lib/events/validation"
import { Permissions } from "@/lib/permissions"

const manualRegistrationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional(),
  organization: z.string().trim().max(120).optional(),
  answers: z.record(z.string(), z.union([z.string().max(500), z.boolean()])).default({}),
}).strict()

const statusValues = ["PENDING", "CONFIRMED", "WAITLISTED", "CANCELLED", "CHECKED_IN"] as const
const statusSchema = z.enum(statusValues)

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user || !Permissions.canViewEventRegistrations(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const event = await db.event.findUnique({ where: { id }, select: { id: true, capacity: true } })
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }

  const url = new URL(request.url)
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1)
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(url.searchParams.get("pageSize") ?? "25", 10) || 25))
  const search = url.searchParams.get("search")?.trim().slice(0, 120)
  const requestedStatus = url.searchParams.get("status")
  const parsedStatus = requestedStatus ? statusSchema.safeParse(requestedStatus) : null
  if (requestedStatus && !parsedStatus?.success) {
    return NextResponse.json({ error: "Unsupported registration status filter." }, { status: 400 })
  }
  const status = parsedStatus?.success ? parsedStatus.data as RegistrationStatus : undefined
  const sort = url.searchParams.get("sort") ?? "createdAt"
  if (!["createdAt", "name", "status"].includes(sort)) {
    return NextResponse.json({ error: "Unsupported registration sort order." }, { status: 400 })
  }
  const sortOrder = url.searchParams.get("order") === "desc" ? "desc" : "asc"
  const where = {
    eventId: event.id,
    ...(status ? { status } : {}),
    ...(search ? {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { email: { contains: search, mode: "insensitive" as const } },
      ],
    } : {}),
  }

  const [registrations, total, confirmed, waitlisted, checkedIn] = await Promise.all([
    db.eventRegistration.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        organization: true,
        answers: true,
        status: true,
        checkedInAt: true,
        createdAt: true,
      },
      orderBy: [
        sort === "createdAt" ? { createdAt: sortOrder } : sort === "name" ? { name: sortOrder } : { status: sortOrder },
        { id: "asc" },
      ],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.eventRegistration.count({ where }),
    db.eventRegistration.count({ where: { eventId: event.id, status: RegistrationStatus.CONFIRMED } }),
    db.eventRegistration.count({ where: { eventId: event.id, status: RegistrationStatus.WAITLISTED } }),
    db.eventRegistration.count({ where: { eventId: event.id, status: RegistrationStatus.CHECKED_IN } }),
  ])

  return NextResponse.json({
    registrations,
    pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    counts: {
      registered: confirmed + checkedIn,
      confirmed,
      waitlisted,
      checkedIn,
      remaining: event.capacity === null ? null : Math.max(0, event.capacity - confirmed - checkedIn),
    },
  })
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canManageEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const parsed = manualRegistrationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid name, email, and optional attendee details." }, { status: 400 })
  }
  const event = await db.event.findUnique({ where: { id } })
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }

  let answers: Prisma.InputJsonValue
  try {
    answers = validateRegistrationAnswers(event.customQuestions, parsed.data.answers)
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    throw error
  }

  try {
    const user = await db.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      select: { id: true },
    })
    const { registration } = await registerForEvent({
      eventId: event.id,
      userId: user?.id,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      organization: parsed.data.organization,
      answers,
    })
    after(async () => {
      try {
        await sendRegistrationEmail(registration.id)
      } catch (error) {
        console.error("Failed to send manually added event registration email.", {
          registrationId: registration.id,
          error,
        })
      }
    })
    return NextResponse.json({ registration: { id: registration.id, status: registration.status } }, { status: 201 })
  } catch (error) {
    if (error instanceof EventRegistrationError) {
      return NextResponse.json({ error: "The attendee could not be added because registration is closed, full, or duplicated." }, { status: 409 })
    }
    throw error
  }
}
