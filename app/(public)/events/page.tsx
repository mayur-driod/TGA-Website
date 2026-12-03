import Link from "next/link"

import EventCard from "@/components/cards/EventCard"
import PageHeader from "@/components/common/PageHeader"
import { db } from "@/lib/db"
import { getEventAvailability } from "@/lib/events/presentation"

type Props = {
  searchParams: Promise<{ tab?: string }>
}

export default async function EventsPage({ searchParams }: Props) {
  const { tab } = await searchParams
  const selectedTab = tab === "past" ? "past" : "upcoming"
  const now = new Date()
  const events = await db.event.findMany({
    where: { status: { in: ["PUBLISHED", "COMPLETED"] } },
    orderBy: { startAt: selectedTab === "past" ? "desc" : "asc" },
  })
  const availability = await getEventAvailability(events.map((event) => event.id))
  const visibleEvents = events.filter((event) =>
    selectedTab === "past"
      ? event.status === "COMPLETED" || event.startAt < now
      : event.status === "PUBLISHED" && event.startAt >= now
  )

  return (
    <>
      <PageHeader
        title="Events"
        subtitle="Discover upcoming activities and revisit events we have already conducted."
      />

      <section className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 lg:px-12">
        <nav className="mb-6 flex w-fit gap-1 rounded-lg bg-muted p-1" aria-label="Event time period">
          <Link
            href="/events"
            aria-current={selectedTab === "upcoming" ? "page" : undefined}
            className={`rounded-md px-4 py-2 text-sm font-medium ${selectedTab === "upcoming" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            Upcoming
          </Link>
          <Link
            href="/events?tab=past"
            aria-current={selectedTab === "past" ? "page" : undefined}
            className={`rounded-md px-4 py-2 text-sm font-medium ${selectedTab === "past" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            Past
          </Link>
        </nav>

        {visibleEvents.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                spotsLeft={availability.get(event.id)?.spotsLeft ?? null}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground" role="status">
            {selectedTab === "past" ? "Past events will appear here as they are completed." : "No upcoming events right now."}
          </p>
        )}
      </section>
    </>
  )
}
