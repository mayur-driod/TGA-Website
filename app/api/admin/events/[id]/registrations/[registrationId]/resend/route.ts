import { after, NextResponse } from "next/server"

import { auth } from "@/lib/auth"
import { isSameOriginRequest } from "@/lib/csrf"
import { db } from "@/lib/db"
import { sendRegistrationEmail } from "@/lib/events/email"
import { Permissions } from "@/lib/permissions"

type Context = { params: Promise<{ id: string; registrationId: string }> }

export async function POST(_request: Request, context: Context) {
  if (!isSameOriginRequest(_request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canViewEventRegistrations(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id, registrationId } = await context.params
  const registration = await db.eventRegistration.findFirst({
    where: { id: registrationId, eventId: id },
    select: { id: true, status: true },
  })
  if (!registration || registration.status === "CANCELLED") {
    return NextResponse.json({ error: "An active registration was not found." }, { status: 404 })
  }

  after(async () => {
    try {
      await sendRegistrationEmail(registration.id)
    } catch (error) {
      console.error("Failed to resend event confirmation.", { registrationId, error })
    }
  })
  return NextResponse.json({ success: true })
}
