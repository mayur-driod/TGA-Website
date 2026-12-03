import { after, NextResponse } from "next/server"
import { z } from "zod"

import { auth } from "@/lib/auth"
import { isSameOriginRequest } from "@/lib/csrf"
import { db } from "@/lib/db"
import { sendRegistrationEmail } from "@/lib/events/email"
import { EventRegistrationError, registerForEvent } from "@/lib/events/registration"
import { validateRegistrationAnswers } from "@/lib/events/validation"
import { rateLimit } from "@/lib/rate-limit"
import { isVerifiedRvuEmail } from "@/lib/rvu-email"

const requestSchema = z.object({
  name: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(254).optional(),
  phone: z.string().trim().max(40).optional(),
  organization: z.string().trim().max(120).optional(),
  source: z.string().trim().max(50).regex(/^[a-zA-Z0-9_-]*$/).optional(),
  answers: z.record(z.string(), z.union([z.string().max(500), z.boolean()])).default({}),
  website: z.string().optional(),
}).strict()

const registrationErrors: Record<string, { status: number; message: string }> = {
  "event-not-found": { status: 404, message: "This event could not be found." },
  "registration-closed": { status: 409, message: "Registration is closed for this event." },
  "registration-not-open": { status: 409, message: "Registration has not opened yet." },
  "event-full": { status: 409, message: "This event is full and does not have a waitlist." },
  "already-registered": { status: 409, message: "This email is already registered for the event." },
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const { id } = await context.params
  const rawBody = await request.text()
  if (rawBody.length > 30_000) {
    return NextResponse.json({ error: "The registration form is too large." }, { status: 413 })
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "The registration form must contain valid JSON." }, { status: 400 })
    }
    throw error
  }

  const parsed = requestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Please correct the highlighted registration details." }, { status: 400 })
  }
  if (parsed.data.website?.trim()) {
    return NextResponse.json({ error: "Unable to process this registration." }, { status: 400 })
  }

  const event = await db.event.findUnique({ where: { id } })
  if (!event || event.status !== "PUBLISHED") {
    return NextResponse.json({ error: "This event is not available for registration." }, { status: 404 })
  }

  const session = await auth()
  if (event.visibility === "RVU_ONLY" && (
    !session?.user?.email ||
    !isVerifiedRvuEmail(session.user.email, session.user.verifiedRvuEmail)
  )) {
    return NextResponse.json({ error: "Sign in with a verified RVU email to register." }, { status: 403 })
  }

  const email = event.visibility === "RVU_ONLY"
    ? session?.user?.email?.trim().toLowerCase()
    : parsed.data.email?.trim().toLowerCase()
  const name = event.visibility === "RVU_ONLY"
    ? session?.user?.name?.trim() || parsed.data.name?.trim()
    : parsed.data.name?.trim()

  if (!email || !name) {
    return NextResponse.json({ error: "Name and email are required." }, { status: 400 })
  }

  let answers
  try {
    answers = validateRegistrationAnswers(event.customQuestions, parsed.data.answers)
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    throw error
  }

  const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  const ip = request.headers.get("x-real-ip") ?? forwardedIp ?? "unknown"
  try {
    const [ipLimit, emailLimit] = await Promise.all([
      rateLimit.limit(`event-register:ip:${ip}`),
      rateLimit.limit(`event-register:email:${email}`),
    ])
    if (!ipLimit.success || !emailLimit.success) {
      return NextResponse.json({ error: "Too many registration attempts. Please try again later." }, { status: 429 })
    }
  } catch (error) {
    console.error("Event registration rate limit failed.", error)
    return NextResponse.json({ error: "Registration is temporarily unavailable. Please try again later." }, { status: 503 })
  }

  try {
    const { registration } = await registerForEvent({
      eventId: event.id,
      userId: session?.user?.id || undefined,
      name,
      email,
      phone: parsed.data.phone,
      organization: parsed.data.organization,
      source: parsed.data.source,
      answers,
    })

    after(async () => {
      try {
        await sendRegistrationEmail(registration.id)
      } catch (error) {
        console.error("Failed to send event registration email.", {
          registrationId: registration.id,
          error,
        })
      }
    })

    return NextResponse.json({
      success: true,
      registration: {
        id: registration.id,
        name: registration.name,
        status: registration.status,
      },
    }, { status: 201 })
  } catch (error) {
    if (error instanceof EventRegistrationError) {
      const mapped = registrationErrors[error.code]
      return NextResponse.json({ error: mapped?.message ?? "Unable to complete this registration." }, {
        status: mapped?.status ?? 409,
      })
    }
    throw error
  }
}
