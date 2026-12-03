import Link from "next/link"

import EventCard from "@/components/cards/EventCard"
import SectionLabel from "@/components/common/SectionLabel"
import { Button } from "@/components/ui/button"
import { db } from "@/lib/db"
import { formatEventDate } from "@/lib/events/format"
import { getEventAvailability } from "@/lib/events/presentation"

export default async function EventsPreview() {
  const events = await db.event.findMany({
    where: { status: "PUBLISHED", startAt: { gte: new Date() } },
    orderBy: [{ isFeatured: "desc" }, { startAt: "asc" }],
    take: 3,
  })
  if (events.length === 0) {
    return null
  }

  const availability = await getEventAvailability(events.map((event) => event.id))
  const featured = events[0]
  const compactEvents = events.slice(1)
  const featuredAvailability = availability.get(featured.id)

  return (
    <section className="bg-secondary/30 px-4 py-14 md:px-8 md:py-16 lg:px-12">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <SectionLabel>Events</SectionLabel>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              Build your impact this month
            </h2>
          </div>
          <Link href="/events" className="hidden text-sm font-medium text-primary hover:underline md:block">
            View all events {"->"}
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
          <article className="rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                {featured.category.toLowerCase()}
              </span>
              <span className="text-xs text-muted-foreground">{formatEventDate(featured.startAt, featured.endAt)}</span>
            </div>

            <h3 className="mt-4 text-lg font-semibold text-foreground sm:text-xl">{featured.title}</h3>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{featured.description}</p>
            <p className="mt-4 text-xs text-muted-foreground">
              {featured.onlineUrl ? "Online" : featured.venue}
              {featuredAvailability?.spotsLeft !== null && featuredAvailability?.spotsLeft !== undefined
                ? ` · ${featuredAvailability.spotsLeft} spots left`
                : " · Unlimited spots"}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button asChild>
                <Link href={`/events/${featured.slug}`}>View event</Link>
              </Button>
              <span className="inline-flex rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                {featured.visibility === "PUBLIC" ? "Open to everyone" : "RVU members only"}
              </span>
            </div>
          </article>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-1">
            {compactEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                spotsLeft={availability.get(event.id)?.spotsLeft ?? null}
              />
            ))}
          </div>
        </div>

        <div className="mt-6 md:hidden">
          <Link href="/events" className="text-sm font-medium text-primary hover:underline">
            View all events {"->"}
          </Link>
        </div>
      </div>
    </section>
  )
}
