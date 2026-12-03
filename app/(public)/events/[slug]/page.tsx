import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

import { RegistrationForm } from "@/components/events/RegistrationForm"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { formatEventDate } from "@/lib/events/format"
import { getEventAvailability } from "@/lib/events/presentation"
import { eventQuestionsSchema } from "@/lib/events/validation"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ src?: string }>
}

export default async function EventDetailPage({ params, searchParams }: Props) {
  const [{ slug }, { src }] = await Promise.all([params, searchParams])
  const sourceTag = src && /^[a-zA-Z0-9_-]{1,50}$/.test(src) ? src : undefined
  const event = await db.event.findUnique({
    where: { slug },
  })

  if (!event || event.status === "DRAFT") {
    notFound()
  }

  const session = await auth()
  const availability = await getEventAvailability([event.id])
  const counts = availability.get(event.id)
  const isFull = counts?.spotsLeft === 0
  const now = new Date()
  const registrationClosed =
    event.status !== "PUBLISHED" ||
    (event.registrationClosesAt !== null && event.registrationClosesAt <= now) ||
    event.startAt <= now
  const registrationNotOpen = event.registrationOpensAt !== null && event.registrationOpensAt > now
  const questions = eventQuestionsSchema.parse(event.customQuestions)
  const existingRegistration = session?.user?.email
    ? await db.eventRegistration.findUnique({
        where: {
          eventId_email: {
            eventId: event.id,
            email: session.user.email.toLowerCase(),
          },
        },
        select: { status: true },
      })
    : null
  const eventDate = formatEventDate(event.startAt, event.endAt)
  const category = event.category.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
  const registrationState = existingRegistration?.status === "CANCELLED"
    ? "This registration was cancelled. Contact the event organizers if you need help."
    : existingRegistration
      ? `You are already ${existingRegistration.status === "WAITLISTED" ? "on the waitlist" : "registered"} for this event.`
      : null

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 md:px-8 lg:px-12">
      <Link href="/events" className="text-sm font-medium text-primary hover:underline">Back to events</Link>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="min-w-0">
          {event.coverImageUrl ? (
            <div className="relative mb-6 aspect-[16/9] overflow-hidden rounded-xl border border-border bg-muted">
              <Image
                src={event.coverImageUrl}
                alt={`${event.title} event cover`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover"
              />
            </div>
          ) : null}
          <div className="inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            {category}
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{event.title}</h1>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
            {event.longDescription || event.description}
          </p>

          {event.tags.length ? (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Event tags">
              {event.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">#{tag}</li>
              ))}
            </ul>
          ) : null}
        </article>

        <aside className="h-fit rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">Event details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-muted-foreground">Date and time</dt><dd className="font-medium text-foreground">{eventDate}</dd></div>
            <div>
              <dt className="text-muted-foreground">{event.onlineUrl ? "Online" : "Venue"}</dt>
              <dd className="font-medium text-foreground">
                {event.onlineUrl ? <a href={event.onlineUrl} className="break-all text-primary underline">{event.onlineUrl}</a> : event.venue}
              </dd>
            </div>
            <div><dt className="text-muted-foreground">Access</dt><dd className="font-medium text-foreground">{event.visibility === "PUBLIC" ? "Open to everyone" : "RVU members only"}</dd></div>
            <div>
              <dt className="text-muted-foreground">Availability</dt>
              <dd className="font-medium text-foreground">
                {isFull ? (event.waitlistEnabled ? "Full · waitlist available" : "Full") : counts?.spotsLeft === null ? "Unlimited spots" : `${counts?.spotsLeft ?? 0} spots left`}
              </dd>
            </div>
          </dl>

          <a
            href={`/api/events/${encodeURIComponent(event.slug)}/calendar.ics`}
            className="mt-4 inline-flex text-sm font-medium text-primary underline underline-offset-4"
          >
            Add to calendar
          </a>

          <div className="mt-5 border-t border-border pt-5">
            {event.status === "CANCELLED" ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" role="status">
                This event has been cancelled.
              </p>
            ) : registrationState ? (
              <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground" role="status">
                {registrationState}
              </p>
            ) : registrationNotOpen ? (
              <p className="text-sm text-muted-foreground" role="status">
                Registration opens {formatEventDate(event.registrationOpensAt!, null)}.
              </p>
            ) : (
              <RegistrationForm
                eventId={event.id}
                eventSlug={event.slug}
                visibility={event.visibility}
                questions={questions}
                initialName={session?.user?.name ?? ""}
                initialEmail={session?.user?.email ?? ""}
                rvuEmailVerified={session?.user?.verifiedRvuEmail ?? false}
                sourceTag={sourceTag}
                registrationClosed={registrationClosed}
                isFull={isFull ?? false}
                waitlistEnabled={event.waitlistEnabled}
              />
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
