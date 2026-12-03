import { NextResponse } from "next/server"
import { RegistrationStatus } from "@prisma/client"
import { z } from "zod"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { createCsv } from "@/lib/events/csv"
import { eventQuestionsSchema } from "@/lib/events/validation"
import { Permissions } from "@/lib/permissions"

const statusSchema = z.enum(["PENDING", "CONFIRMED", "WAITLISTED", "CANCELLED", "CHECKED_IN"])

function formatExportDate(value: Date | null) {
  return value
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      }).format(value)
    : ""
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user || !Permissions.canExportEventRegistrations(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const event = await db.event.findUnique({ where: { id }, select: { id: true, slug: true, title: true, customQuestions: true } })
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }

  const url = new URL(request.url)
  const requestedStatus = url.searchParams.get("status")
  const parsedStatus = requestedStatus ? statusSchema.safeParse(requestedStatus) : null
  if (requestedStatus && !parsedStatus?.success) {
    return NextResponse.json({ error: "Unsupported registration status filter." }, { status: 400 })
  }
  const search = url.searchParams.get("search")?.trim().slice(0, 120)
  const status = parsedStatus?.success ? parsedStatus.data as RegistrationStatus : undefined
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
  const [registrations, questions] = await Promise.all([
    db.eventRegistration.findMany({
      where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        name: true,
        email: true,
        phone: true,
        organization: true,
        source: true,
        answers: true,
        status: true,
        checkedInAt: true,
        createdAt: true,
      },
    }),
    Promise.resolve(eventQuestionsSchema.parse(event.customQuestions)),
  ])
  const headers = [
    "Event",
    "Name",
    "Email",
    "Phone",
    "Organization / department",
    "Status",
    "Checked in at",
    "Registered at",
    "Source",
    ...questions.map((question) => question.label),
  ]
  const rows = registrations.map((registration) => {
    const answers = registration.answers && typeof registration.answers === "object" && !Array.isArray(registration.answers)
      ? registration.answers
      : null
    return [
      event.title,
      registration.name,
      registration.email,
      registration.phone,
      registration.organization,
      registration.status,
      formatExportDate(registration.checkedInAt),
      formatExportDate(registration.createdAt),
      registration.source,
      ...questions.map((question) => {
        const answer = answers?.[question.id]
        return typeof answer === "boolean" ? (answer ? "Yes" : "No") : answer
      }),
    ]
  })

  await db.eventAuditLog.create({
    data: {
      eventId: event.id,
      actorId: session.user.id,
      action: "EXPORT_REGISTRATIONS_CSV",
      details: { search: search ?? null, status: status ?? null, rowCount: rows.length },
    },
  })

  return new Response(createCsv(headers, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-registrations.csv"`,
      "Cache-Control": "private, no-store",
    },
  })
}
