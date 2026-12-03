import { EventCategory, EventStatus, EventVisibility, Prisma } from "@prisma/client"

import { eventInputSchema, parseIstDateTime } from "@/lib/events/validation"

export function parseEventInput(value: unknown) {
  const parsed = eventInputSchema.safeParse(value)
  if (!parsed.success) {
    return { success: false as const, error: parsed.error }
  }

  const data = parsed.data
  const startAt = parseIstDateTime(data.startAt)
  const endAt = data.endAt ? parseIstDateTime(data.endAt) : null
  const registrationOpensAt = data.registrationOpensAt
    ? parseIstDateTime(data.registrationOpensAt)
    : null
  const registrationClosesAt = data.registrationClosesAt
    ? parseIstDateTime(data.registrationClosesAt)
    : null

  if (!startAt || (data.endAt && !endAt) || (data.registrationOpensAt && !registrationOpensAt) ||
      (data.registrationClosesAt && !registrationClosesAt)) {
    return { success: false as const, error: new Error("Please provide valid event date and time values.") }
  }
  if (endAt && endAt <= startAt) {
    return { success: false as const, error: new Error("The event end time must be after its start time.") }
  }
  if (registrationOpensAt && registrationClosesAt && registrationClosesAt <= registrationOpensAt) {
    return { success: false as const, error: new Error("Registration must close after it opens.") }
  }
  if (registrationClosesAt && registrationClosesAt > startAt) {
    return { success: false as const, error: new Error("Registration must close before the event starts.") }
  }
  if (data.visibility === "PUBLIC" && data.status === "PUBLISHED" && !data.venue && !data.onlineUrl) {
    return { success: false as const, error: new Error("Add a venue or an online event link before publishing.") }
  }

  let coverImageUrl: string | null = null
  if (data.coverImageUrl) {
    try {
      const coverUrl = new URL(data.coverImageUrl)
      if (coverUrl.protocol !== "https:" || coverUrl.hostname !== "res.cloudinary.com") {
        return { success: false as const, error: new Error("The cover image must use the approved Cloudinary host.") }
      }
      coverImageUrl = coverUrl.toString()
    } catch (error) {
      if (error instanceof TypeError) {
        return { success: false as const, error: new Error("The cover image URL is invalid.") }
      }
      throw error
    }
  }

  return {
    success: true as const,
    data: {
      title: data.title,
      slug: data.slug,
      description: data.description,
      startAt,
      endAt,
      venue: data.venue || null,
      onlineUrl: data.onlineUrl || null,
      category: data.category as EventCategory,
      capacity: data.capacity,
      coverImageUrl,
      visibility: data.visibility as EventVisibility,
      status: data.status as EventStatus,
      registrationOpensAt,
      registrationClosesAt,
      confirmationMessage: data.confirmationMessage,
      waitlistEnabled: data.waitlistEnabled,
      customQuestions: data.customQuestions as Prisma.InputJsonValue,
      tags: data.tags,
      isFeatured: data.isFeatured,
    },
  }
}
