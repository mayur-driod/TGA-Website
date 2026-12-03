import Link from "next/link"
import { notFound } from "next/navigation"
import { RegistrationStatus } from "@prisma/client"

import { EventAdminActions } from "@/components/admin/EventAdminActions"
import { EventQrDownloader } from "@/components/admin/EventQrDownloader"
import { EventRegistrationsTable } from "@/components/admin/EventRegistrationsTable"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { formatEventDate } from "@/lib/events/format"
import { eventQuestionsSchema } from "@/lib/events/validation"

type Props = {
  params: Promise<{ id: string }>
}

export default async function AdminEventPage({ params }: Props) {
  const { id } = await params
  const [event, session] = await Promise.all([
    db.event.findUnique({ where: { id } }),
    auth(),
  ])
  if (!event || !session?.user) {
    notFound()
  }

  const [confirmed, checkedIn, waitlisted] = await Promise.all([
    db.eventRegistration.count({ where: { eventId: event.id, status: RegistrationStatus.CONFIRMED } }),
    db.eventRegistration.count({ where: { eventId: event.id, status: RegistrationStatus.CHECKED_IN } }),
    db.eventRegistration.count({ where: { eventId: event.id, status: RegistrationStatus.WAITLISTED } }),
  ])
  const sourceCounts = await db.eventRegistration.groupBy({
    by: ["source"],
    where: { eventId: event.id },
    _count: { _all: true },
    orderBy: { _count: { source: "desc" } },
  })
  const registered = confirmed + checkedIn
  const remaining = event.capacity === null ? null : Math.max(0, event.capacity - registered)
  const usagePercent = event.capacity ? Math.min(100, Math.round((registered / event.capacity) * 100)) : 0
  const questions = eventQuestionsSchema.parse(event.customQuestions)

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/events" className="text-sm font-medium text-primary hover:underline">Back to events</Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">{event.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{formatEventDate(event.startAt, event.endAt)} · {event.venue ?? (event.onlineUrl ? "Online" : "Venue TBD")}</p>
        </div>
        <EventAdminActions
          eventId={event.id}
          eventSlug={event.slug}
          eventTitle={event.title}
          role={session.user.role}
          status={event.status}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Status</p><p className="mt-1 font-semibold text-foreground">{event.status}</p></div>
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Registered</p><p className="mt-1 font-semibold text-foreground">{registered}{event.capacity ? ` / ${event.capacity}` : " · unlimited"}</p></div>
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Checked in</p><p className="mt-1 font-semibold text-foreground">{checkedIn}</p></div>
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Waitlisted</p><p className="mt-1 font-semibold text-foreground">{waitlisted}</p></div>
      </div>

      <section className="rounded-lg border border-border bg-card p-4" aria-label="Capacity usage">
        <div className="mb-2 flex justify-between text-sm"><span className="font-medium text-foreground">Capacity usage</span><span className="text-muted-foreground">{remaining === null ? "Unlimited capacity" : `${remaining} spots remaining`}</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={usagePercent} aria-valuemin={0} aria-valuemax={100} aria-label="Event capacity used">
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${usagePercent}%` }} />
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4" aria-labelledby="registration-sources">
        <h2 id="registration-sources" className="font-semibold text-foreground">Registration sources</h2>
        {sourceCounts.length ? (
          <ul className="mt-3 flex flex-wrap gap-3 text-sm text-muted-foreground">
            {sourceCounts.map(({ source, _count }) => (
              <li key={source ?? "unattributed"} className="rounded-md border border-border px-3 py-2">
                {source ?? "Unattributed"} <span className="font-semibold text-foreground">{_count._all}</span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted-foreground">No registrations yet.</p>}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <EventRegistrationsTable eventId={event.id} questions={questions} />
        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="font-semibold text-foreground">Check-in</h2>
            <p className="mt-1 text-sm text-muted-foreground">Search for a registered attendee by name or email on event day.</p>
            <Link href={`/admin/events/${event.id}/check-in`} className="mt-3 inline-flex text-sm font-medium text-primary underline">Open check-in</Link>
          </section>
          <EventQrDownloader eventId={event.id} eventSlug={event.slug} status={event.status} />
        </div>
      </div>
    </section>
  )
}
