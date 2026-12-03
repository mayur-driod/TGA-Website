import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { EventCheckIn } from "@/components/admin/EventCheckIn"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { Permissions } from "@/lib/permissions"

type Props = {
  params: Promise<{ id: string }>
}

export default async function EventCheckInPage({ params }: Props) {
  const { id } = await params
  const [session, event] = await Promise.all([
    auth(),
    db.event.findUnique({ where: { id }, select: { id: true, title: true } }),
  ])
  if (!session?.user) {
    redirect("/sign-in")
  }
  if (!Permissions.canCheckInAttendees(session.user.role)) {
    redirect("/sign-in?error=unauthorized")
  }
  if (!event) {
    notFound()
  }

  return (
    <section className="mx-auto w-full max-w-4xl space-y-5">
      <div>
        <Link href={`/admin/events/${event.id}`} className="text-sm font-medium text-primary hover:underline">Back to event</Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Check in attendees</h1>
        <p className="mt-1 text-muted-foreground">{event.title}</p>
      </div>
      <EventCheckIn eventId={event.id} />
    </section>
  )
}
