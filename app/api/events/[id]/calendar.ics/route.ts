import { NextResponse } from "next/server"

import { createCalendarFile } from "@/lib/events/calendar"
import { db } from "@/lib/db"

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const event = await db.event.findUnique({
    where: { slug: id },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      startAt: true,
      endAt: true,
      venue: true,
      onlineUrl: true,
      status: true,
    },
  })

  if (!event || event.status === "DRAFT") {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }
  if (event.status === "CANCELLED") {
    return NextResponse.json({ error: "This event has been cancelled." }, { status: 410 })
  }

  return new Response(createCalendarFile(event), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
      "Cache-Control": "no-store",
    },
  })
}
