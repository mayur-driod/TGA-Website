import type { Event } from "@prisma/client"

function escapeCalendarText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
}

function formatUtc(value: Date) {
  return value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
}

export function createCalendarFile(event: Pick<Event, "id" | "slug" | "title" | "description" | "startAt" | "endAt" | "venue" | "onlineUrl">) {
  const endAt = event.endAt ?? new Date(event.startAt.getTime() + 60 * 60 * 1000)
  const location = event.onlineUrl ?? event.venue ?? ""
  const eventUrl = `${process.env.NEXTAUTH_URL ?? process.env.AUTH_URL ?? "http://localhost:3000"}/events/${encodeURIComponent(event.slug)}`
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Green Alliance//Event Calendar//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@thegreenalliance`,
    `DTSTAMP:${formatUtc(new Date())}`,
    `DTSTART:${formatUtc(event.startAt)}`,
    `DTEND:${formatUtc(endAt)}`,
    `SUMMARY:${escapeCalendarText(event.title)}`,
    `DESCRIPTION:${escapeCalendarText(event.description)}\\n${escapeCalendarText(eventUrl)}`,
    `LOCATION:${escapeCalendarText(location)}`,
    `URL:${eventUrl}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
  return lines.join("\r\n")
}
