import { PrismaClient, EventCategory } from "@prisma/client"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

export async function seedMissingEvents(db) {
  const raw = await readFile(new URL("../data/events.json", import.meta.url), "utf-8")
  const events = JSON.parse(raw)

  for (const event of events) {
    if (await db.event.findUnique({ where: { slug: event.slug }, select: { id: true } })) {
      continue
    }

    const timeParts = event.time.match(
      /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*$/i
    )
    const parseTime = (hour, minute, meridiem) => {
      let normalizedHour = Number(hour) % 12
      if (meridiem.toUpperCase() === "PM") normalizedHour += 12
      return `${String(normalizedHour).padStart(2, "0")}:${minute}:00+05:30`
    }
    const startAt = timeParts
      ? new Date(`${event.date}T${parseTime(timeParts[1], timeParts[2], timeParts[3])}`)
      : new Date(`${event.date}T00:00:00+05:30`)
    const endAt = timeParts
      ? new Date(`${event.date}T${parseTime(timeParts[4], timeParts[5], timeParts[6])}`)
      : null
    const categoryByType = {
      Birdwatch: EventCategory.BIRDWATCH,
      Cleanup: EventCategory.CLEANUP,
      Talk: EventCategory.TALK,
      Workshop: EventCategory.WORKSHOP,
      Competition: EventCategory.COMPETITION,
    }
    const visibility = event.requiresRvuEmail === false ? "PUBLIC" : "RVU_ONLY"
    const status = event.isPublished === false
      ? "DRAFT"
      : startAt.getTime() < Date.now()
        ? "COMPLETED"
        : "PUBLISHED"

    await db.event.create({
      data: {
        slug: event.slug,
        title: event.title,
        description: event.shortDescription,
        longDescription: event.fullDescription,
        startAt,
        endAt,
        venue: event.location,
        category: categoryByType[event.type] ?? EventCategory.OTHER,
        capacity: event.spotsTotal ?? null,
        coverImageUrl: event.coverImage ?? null,
        tags: event.tags,
        visibility,
        status,
        confirmationMessage: "",
        waitlistEnabled: true,
        customQuestions: [],
        isFeatured: Boolean(event.featured),
      },
    })
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const db = new PrismaClient()
  await seedMissingEvents(db)
    .catch((error) => {
      console.error("Failed to seed missing event data.", error)
      process.exitCode = 1
    })
    .finally(() => db.$disconnect())
}
