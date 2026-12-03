import { notFound } from "next/navigation"

import { EventCreateForm } from "@/components/admin/EventCreateForm"
import { db } from "@/lib/db"
import { toDateTimeInput } from "@/lib/events/validation"
import { eventQuestionsSchema } from "@/lib/events/validation"
import { isRvuEmailAddress } from "@/lib/rvu-email"

type Props = {
  params: Promise<{ id: string }>
}

export default async function AdminEditEventPage({ params }: Props) {
  const { id } = await params
  const event = await db.event.findUnique({ where: { id } })
  if (!event) {
    notFound()
  }

  const registrants = await db.eventRegistration.findMany({
    where: { eventId: event.id },
    select: { email: true },
  })
  const nonRvuRegistrationCount = registrants.filter(({ email }) => !isRvuEmailAddress(email)).length
  const questions = eventQuestionsSchema.parse(event.customQuestions)

  return (
    <section className="mx-auto w-full max-w-5xl">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">Edit event</h1>
      <p className="mt-2 text-sm text-muted-foreground">Update event details, registration settings, and confirmation messaging.</p>
      <div className="mt-6">
        <EventCreateForm
          eventId={event.id}
          nonRvuRegistrationCount={nonRvuRegistrationCount}
          initialEvent={{
            title: event.title,
            slug: event.slug,
            description: event.description,
            startAt: toDateTimeInput(event.startAt),
            endAt: toDateTimeInput(event.endAt),
            venue: event.venue ?? "",
            onlineUrl: event.onlineUrl ?? "",
            category: event.category,
            capacity: event.capacity,
            coverImageUrl: event.coverImageUrl ?? "",
            visibility: event.visibility,
            status: event.status,
            registrationOpensAt: toDateTimeInput(event.registrationOpensAt),
            registrationClosesAt: toDateTimeInput(event.registrationClosesAt),
            confirmationMessage: event.confirmationMessage,
            waitlistEnabled: event.waitlistEnabled,
            customQuestions: questions,
            tags: event.tags,
            isFeatured: event.isFeatured,
          }}
        />
      </div>
    </section>
  )
}
