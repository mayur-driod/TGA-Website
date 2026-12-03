import Image from "next/image"
import Link from "next/link"
import type { Event } from "@prisma/client"

import { formatEventDate } from "@/lib/events/format"

type Props = {
  event: Pick<Event, "id" | "slug" | "title" | "description" | "startAt" | "endAt" | "venue" | "onlineUrl" | "category" | "visibility" | "capacity" | "coverImageUrl" | "waitlistEnabled">
  spotsLeft: number | null
}

export default function EventCard({ event, spotsLeft }: Props) {
  const isFull = spotsLeft === 0
  const category = event.category.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group block overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {event.coverImageUrl ? (
        <div className="relative aspect-[16/9] bg-muted">
          <Image
            src={event.coverImageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform group-hover:scale-[1.02]"
          />
        </div>
      ) : null}
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-border px-3 py-1 text-[11px] font-medium text-muted-foreground">
            {category}
          </span>
          <span className="text-xs text-muted-foreground">{formatEventDate(event.startAt, event.endAt)}</span>
        </div>
        <h3 className="mt-3 text-base font-semibold text-foreground">{event.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{event.description}</p>
        <p className="mt-3 text-xs text-muted-foreground">{event.onlineUrl ? "Online" : event.venue}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-secondary-foreground">
            {event.visibility === "PUBLIC" ? "Open to everyone" : "RVU members only"}
          </span>
          {isFull ? (
            <span className="text-xs font-medium text-destructive">
              {event.waitlistEnabled ? "Full · Waitlist" : "Full"}
            </span>
          ) : spotsLeft !== null ? (
            <span className="text-xs text-muted-foreground">{spotsLeft} {spotsLeft === 1 ? "spot" : "spots"} left</span>
          ) : (
            <span className="text-xs text-muted-foreground">Registration open</span>
          )}
        </div>
      </div>
    </Link>
  )
}
