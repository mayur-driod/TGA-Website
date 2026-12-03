import Link from "next/link"

import { db } from "@/lib/db"
import { getEventAvailability } from "@/lib/events/presentation"

export default async function AdminEventsPage() {
  const events = await db.event.findMany({ orderBy: { startAt: "desc" } })
  const availability = await getEventAvailability(events.map((event) => event.id))

  return (
    <section className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Events</h1>
          <p className="mt-2 text-sm text-muted-foreground">Create events and manage attendee registrations.</p>
        </div>
        <Link href="/admin/events/new" className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">New event</Link>
      </div>

      {events.length === 0 ? (
        <p className="mt-6 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">No events created yet.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr><th className="px-4 py-3 font-medium">Event</th><th className="px-4 py-3 font-medium">Date</th><th className="px-4 py-3 font-medium">Access</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Capacity</th></tr>
              </thead>
              <tbody>
                {events.map((event) => {
                  const attendeeCount = availability.get(event.id)?.confirmed ?? 0
                  return (
                    <tr key={event.id} className="border-t border-border">
                      <td className="px-4 py-3"><Link href={`/admin/events/${event.id}`} className="font-medium text-foreground hover:underline">{event.title}</Link><span className="mt-0.5 block text-xs text-muted-foreground">/{event.slug}</span></td>
                      <td className="px-4 py-3 text-muted-foreground">{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(event.startAt)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{event.visibility === "PUBLIC" ? "Everyone" : "RVU only"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{event.status}</td>
                      <td className="px-4 py-3 text-muted-foreground">{event.capacity === null ? `${attendeeCount} · unlimited` : `${attendeeCount} / ${event.capacity}`}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
