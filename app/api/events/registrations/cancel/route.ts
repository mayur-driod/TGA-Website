import { after, NextResponse } from "next/server"
import { z } from "zod"

import { sendCancellationEmail, sendPromotionEmail } from "@/lib/events/email"
import { cancelRegistrationByToken, EventRegistrationError } from "@/lib/events/registration"
import { isSameOriginRequest } from "@/lib/csrf"

const bodySchema = z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) }).strict()

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const body = await request.json().catch(() => null)
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "A valid cancellation token is required." }, { status: 400 })
  }

  try {
    const result = await cancelRegistrationByToken(parsed.data.token)
    after(async () => {
      const emailTasks = [
        sendCancellationEmail(result.cancelled.id),
        ...result.promoted.map((registration) => sendPromotionEmail(registration.id)),
      ]
      const outcomes = await Promise.allSettled(emailTasks)
      outcomes.forEach((outcome, index) => {
        if (outcome.status === "rejected") {
          console.error("Failed to send event cancellation or waitlist promotion email.", {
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
