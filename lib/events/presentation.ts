import { RegistrationStatus } from "@prisma/client"

import { db } from "@/lib/db"

export async function getEventAvailability(eventIds: string[]) {
  if (eventIds.length === 0) {
    return new Map<string, { confirmed: number; waitlisted: number; spotsLeft: number | null }>()
  }

  const grouped = await db.eventRegistration.groupBy({
    by: ["eventId", "status"],
    where: { eventId: { in: eventIds } },
    _count: { _all: true },
  })
  const counts = new Map<string, { confirmed: number; waitlisted: number; checkedIn: number }>()

  for (const row of grouped) {
    const eventCounts = counts.get(row.eventId) ?? { confirmed: 0, waitlisted: 0, checkedIn: 0 }
    if (row.status === RegistrationStatus.CONFIRMED) eventCounts.confirmed += row._count._all
    if (row.status === RegistrationStatus.WAITLISTED) eventCounts.waitlisted += row._count._all
    if (row.status === RegistrationStatus.CHECKED_IN) eventCounts.checkedIn += row._count._all
    counts.set(row.eventId, eventCounts)
  }

  const result = new Map<string, { confirmed: number; waitlisted: number; spotsLeft: number | null }>()
  for (const eventId of eventIds) {
    const eventCounts = counts.get(eventId) ?? { confirmed: 0, waitlisted: 0, checkedIn: 0 }
    const event = eventCounts
    result.set(eventId, {
      confirmed: event.confirmed + event.checkedIn,
      waitlisted: event.waitlisted,
      spotsLeft: null,
    })
  }

  const events = await db.event.findMany({
    where: { id: { in: eventIds } },
    select: { id: true, capacity: true },
  })
  for (const event of events) {
    const availability = result.get(event.id)
    if (availability) {
      availability.spotsLeft = event.capacity === null
        ? null
        : Math.max(0, event.capacity - availability.confirmed)
    }
  }

  return result
}

