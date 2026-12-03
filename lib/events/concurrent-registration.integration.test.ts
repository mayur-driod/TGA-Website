import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { randomUUID } from "node:crypto"
import { EventCategory, PrismaClient } from "@prisma/client"

import { registerForEvent } from "./registration"

const databaseUrl = process.env.EVENTS_TEST_DATABASE_URL
const integration = databaseUrl ? describe : describe.skip
const database = databaseUrl
  ? new PrismaClient({ datasources: { db: { url: databaseUrl } } })
  : null

integration("concurrent event registrations", () => {
  let eventId: string

  beforeAll(async () => {
    if (!database) return
    const event = await database.event.create({
      data: {
        slug: `capacity-test-${randomUUID()}`,
        title: "Capacity concurrency test",
        description: "Temporary database integration test event.",
        startAt: new Date("2099-01-01T10:00:00.000Z"),
        venue: "Test venue",
        category: EventCategory.OTHER,
        capacity: 7,
        visibility: "PUBLIC",
        status: "PUBLISHED",
        waitlistEnabled: true,
        customQuestions: [],
      },
      select: { id: true },
    })
    eventId = event.id
  })

  afterAll(async () => {
    if (!database) return
    if (eventId) await database.event.delete({ where: { id: eventId } })
    await database.$disconnect()
  })

  it("never confirms more registrations than capacity under parallel sign-up", async () => {
    if (!database || !eventId) throw new Error("The integration database is unavailable.")

    const results = await Promise.allSettled(
      Array.from({ length: 40 }, (_, index) => registerForEvent({
        eventId,
        name: `Attendee ${index}`,
        email: `attendee-${index}@example.test`,
        answers: {},
      }, database))
    )
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(40)

    const confirmed = await database.eventRegistration.count({
      where: { eventId, status: "CONFIRMED" },
    })
    const waitlisted = await database.eventRegistration.count({
      where: { eventId, status: "WAITLISTED" },
    })
    expect(confirmed).toBe(7)
    expect(waitlisted).toBe(33)
  }, 60_000)
})
