import { getEmailTransport, requireEmailFrom } from "@/lib/email"
import { SITE_URL } from "@/lib/constants"
import { db } from "@/lib/db"

type ConfirmationValues = {
  name: string
  eventTitle: string
  date: string
  venue: string
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
}

export function renderConfirmationMessage(template: string, values: ConfirmationValues, html = false) {
  const safeTemplate = html ? escapeHtml(template) : template
  const rendered = safeTemplate.replace(/\{\{(name|eventTitle|date|venue)\}\}/g, (_match, key: keyof ConfirmationValues) => {
    const value = values[key]
    return html ? escapeHtml(value) : value
  })
  return html ? rendered.replace(/\r?\n/g, "<br />") : rendered
}

function formatEventDate(startAt: Date, endAt: Date | null) {
  const date = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(startAt)
  const start = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(startAt)
  const end = endAt
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }).format(endAt)
    : null
  return `${date} · ${start}${end ? ` – ${end}` : ""} IST`
}

function emailLayout(title: string, content: string) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background:#f2f4ee;color:#26352a;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:auto;background:#fff;border:1px solid #e3e8de;border-radius:16px;overflow:hidden;">
      <tr><td style="padding:20px 24px;border-bottom:1px solid #e8ece5;color:#315b36;font-size:13px;font-weight:700;letter-spacing:1px;">THE GREEN ALLIANCE · RV UNIVERSITY</td></tr>
      <tr><td style="padding:26px 24px 12px;"><h1 style="margin:0;color:#213e29;font-size:25px;line-height:1.3;">${title}</h1></td></tr>
      <tr><td style="padding:12px 24px 28px;color:#354237;font-size:15px;line-height:1.7;">${content}</td></tr>
      <tr><td style="padding:18px 24px;background:#f8f9f6;color:#6b756b;font-size:12px;line-height:1.6;">With care for nature,<br><strong style="color:#315b36;">The Green Alliance</strong><br><a href="${SITE_URL}" style="color:#315b36;">Visit our website</a></td></tr>
    </table>
  </body>
</html>`
}

function eventDetailsHtml(event: {
  title: string
  startAt: Date
  endAt: Date | null
  venue: string | null
  onlineUrl: string | null
}) {
  const venue = event.onlineUrl
    ? `<a href="${escapeHtml(event.onlineUrl)}">${escapeHtml(event.onlineUrl)}</a>`
    : escapeHtml(event.venue ?? "Venue to be announced")
  return `<p><strong>${escapeHtml(event.title)}</strong><br>${escapeHtml(formatEventDate(event.startAt, event.endAt))}<br>${venue}</p>`
}

export async function sendRegistrationEmail(registrationId: string) {
  const registration = await db.eventRegistration.findUnique({
    where: { id: registrationId },
    include: { event: true },
  })
  if (!registration || registration.status === "CANCELLED") {
    return
  }

  const event = registration.event
  const eventDate = formatEventDate(event.startAt, event.endAt)
  const venue = event.onlineUrl ?? event.venue ?? "Venue to be announced"
  const values = {
    name: registration.name,
    eventTitle: event.title,
    date: eventDate,
    venue,
  }
  const customHtml = renderConfirmationMessage(event.confirmationMessage, values, true)
  const customText = renderConfirmationMessage(event.confirmationMessage, values)
  const eventUrl = new URL(`/events/${encodeURIComponent(event.slug)}`, SITE_URL).toString()
  const calendarUrl = new URL(`/api/events/${encodeURIComponent(event.slug)}/calendar.ics`, SITE_URL).toString()
  const cancellationUrl = new URL("/events/cancel", SITE_URL)
  cancellationUrl.searchParams.set("token", registration.cancellationToken)
  const isWaitlisted = registration.status === "WAITLISTED"
  const personalized = customHtml
    ? `<p>${escapeHtml(registration.name)},</p><p>${customHtml}</p>`
    : `<p>${escapeHtml(registration.name)},</p>`
  const content = `${personalized}
    <p>${isWaitlisted ? "You are on the waitlist for this event. We will email you if a place opens." : "Your registration is confirmed. We look forward to seeing you there."}</p>
    ${eventDetailsHtml(event)}
    <p><a href="${escapeHtml(eventUrl)}">Event details</a> · <a href="${escapeHtml(calendarUrl)}">Add to calendar</a></p>
    <p><a href="${escapeHtml(cancellationUrl.toString())}">Cancel registration</a></p>`

  const text = [
    isWaitlisted ? `You are waitlisted for ${event.title}.` : `Your registration for ${event.title} is confirmed.`,
    "",
    `Hi ${registration.name},`,
    customText,
    "",
    `When: ${eventDate}`,
    `Where: ${venue}`,
    `Event: ${eventUrl}`,
    `Add to calendar: ${calendarUrl}`,
    `Cancel registration: ${cancellationUrl.toString()}`,
  ].filter(Boolean).join("\n")

  await getEmailTransport().sendMail({
    from: requireEmailFrom(),
    to: registration.email,
    subject: `${isWaitlisted ? "Waitlist" : "Registration confirmed"}: ${event.title}`,
    text,
    html: emailLayout(isWaitlisted ? "You’re on the waitlist" : "Your place is confirmed", content),
  })
}

export async function sendPromotionEmail(registrationId: string) {
  await sendRegistrationEmail(registrationId)
}

export async function sendCancellationEmail(registrationId: string) {
  const registration = await db.eventRegistration.findUnique({
    where: { id: registrationId },
    include: { event: true },
  })
  if (!registration) {
    return
  }

  await getEmailTransport().sendMail({
    from: requireEmailFrom(),
    to: registration.email,
    subject: `Registration cancelled: ${registration.event.title}`,
    text: `Your registration for ${registration.event.title} has been cancelled.`,
    html: emailLayout("Registration cancelled", `<p>Your registration for <strong>${escapeHtml(registration.event.title)}</strong> has been cancelled.</p>`),
  })
}

export async function sendEventNotice(eventId: string, message: "cancelled" | "updated") {
  const registrations = await db.eventRegistration.findMany({
    where: {
      eventId,
      status: { in: ["CONFIRMED", "WAITLISTED", "CHECKED_IN"] },
    },
    include: { event: true },
  })
  const event = registrations[0]?.event ?? await db.event.findUnique({ where: { id: eventId } })
  if (!event) {
    return
  }

  const cancelled = message === "cancelled"
  await Promise.all(registrations.map((registration) =>
    getEmailTransport().sendMail({
      from: requireEmailFrom(),
      to: registration.email,
      subject: `${cancelled ? "Event cancelled" : "Event updated"}: ${event.title}`,
      text: cancelled
        ? `${event.title} has been cancelled. We are sorry for the inconvenience.`
        : `${event.title} has been updated. Please review the latest event details: ${new URL(`/events/${encodeURIComponent(event.slug)}`, SITE_URL)}`,
      html: emailLayout(
        cancelled ? "This event has been cancelled" : "Event details updated",
        `${eventDetailsHtml(event)}<p>${cancelled ? "We are sorry for the inconvenience." : "Please review the latest details on the event page."}</p>`
      ),
    })
  ))
}

