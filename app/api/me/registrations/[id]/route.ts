import { after, NextResponse } from "next/server"

import { auth } from "@/lib/auth"
import { isSameOriginRequest } from "@/lib/csrf"
import { sendCancellationEmail, sendPromotionEmail } from "@/lib/events/email"
import { cancelRegistration, EventRegistrationError } from "@/lib/events/registration"
import { db } from "@/lib/db"

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(_request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to cancel this registration." }, { status: 401 })
  }

  const { id } = await context.params
  const registration = await db.eventRegistration.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, eventId: true },
  })
  if (!registration) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 })
  }

  try {
    const result = await cancelRegistration(registration.id, registration.eventId)
    after(async () => {
      const emailTasks = [
        sendCancellationEmail(result.cancelled.id),
        ...result.promoted.map((promoted) => sendPromotionEmail(promoted.id)),
      ]
      const outcomes = await Promise.allSettled(emailTasks)
      outcomes.forEach((outcome, index) => {
        if (outcome.status === "rejected") {
          console.error("Failed to send cancellation or waitlist promotion email.", {
            registrationId: index === 0 ? result.cancelled.id : result.promoted[index - 1]?.id,
            error: outcome.reason,
          })
        }
      })
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof EventRegistrationError) {
      return NextResponse.json({ error: "This registration cannot be cancelled." }, { status: 409 })
    }
    throw error
  }
}
