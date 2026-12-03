import { after, NextResponse } from "next/server"
import { z } from "zod"

import { auth } from "@/lib/auth"
import { isSameOriginRequest } from "@/lib/csrf"
import { sendCancellationEmail, sendPromotionEmail } from "@/lib/events/email"
import { cancelRegistration, EventRegistrationError, promoteRegistration } from "@/lib/events/registration"
import { Permissions } from "@/lib/permissions"

type Context = { params: Promise<{ id: string; registrationId: string }> }

export async function PATCH(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canManageEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }
  const { id, registrationId } = await context.params
  const body = await request.json().catch(() => null)
  const parsed = z.object({ action: z.literal("promote") }).safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Unsupported registration action." }, { status: 400 })
  }

  try {
    const registration = await promoteRegistration(id, registrationId)
    after(async () => {
      try {
        await sendPromotionEmail(registration.id)
      } catch (error) {
        console.error("Failed to send manual waitlist promotion email.", {
          registrationId: registration.id,
          error,
        })
      }
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof EventRegistrationError) {
      return NextResponse.json({ error: error.code === "event-full" ? "The event has no available places." : "This registration cannot be promoted." }, { status: 409 })
    }
    throw error
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canManageEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }
  const { id, registrationId } = await context.params

  try {
    const result = await cancelRegistration(registrationId, id)
    after(async () => {
      const outcomes = await Promise.allSettled([
        sendCancellationEmail(result.cancelled.id),
        ...result.promoted.map((registration) => sendPromotionEmail(registration.id)),
      ])
      outcomes.forEach((outcome) => {
        if (outcome.status === "rejected") {
          console.error("Failed to send organizer cancellation or promotion email.", {
            registrationId,
            error: outcome.reason,
          })
        }
      })
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof EventRegistrationError) {
      return NextResponse.json({ error: "This registration cannot be removed." }, { status: 409 })
    }
    throw error
  }
}
