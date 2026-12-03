import Link from "next/link"
import { redirect } from "next/navigation"
import { RegistrationStatus } from "@prisma/client"
import { z } from "zod"

import { PrintButton } from "@/components/admin/PrintButton"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { formatEventDate } from "@/lib/events/format"
import { Permissions } from "@/lib/permissions"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ search?: string; status?: string }>
}

const statusSchema = z.enum(["PENDING", "CONFIRMED", "WAITLISTED", "CANCELLED", "CHECKED_IN"])

export default async function EventAttendeePrintPage({ params, searchParams }: Props) {
  const [{ id }, filters, session] = await Promise.all([params, searchParams, auth()])
  if (!session?.user) redirect("/sign-in")
  if (!Permissions.canExportEventRegistrations(session.user.role)) redirect("/sign-in?error=unauthorized")

  const event = await db.event.findUnique({ where: { id } })
  if (!event) {
    return <p className="p-8">Event not found.</p>
  }

  const search = filters.search?.trim().slice(0, 120)
  const statusParsed = filters.status && filters.status !== "ALL"
    ? statusSchema.safeParse(filters.status)
    : null
  if (filters.status && filters.status !== "ALL" && !statusParsed?.success) {
    return <p className="p-8">Unsupported registration status filter.</p>
  }
  const status = statusParsed?.success ? statusParsed.data as RegistrationStatus : undefined
  const where = {
    eventId: event.id,
    ...(status ? { status } : {}),
    ...(search ? {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { email: { contains: search, mode: "insensitive" as const } },
      ],
    } : {}),
  }
  const [registrations, total, checkedIn] = await Promise.all([
    db.eventRegistration.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { name: true, email: true, organization: true, status: true },
    }),
    db.eventRegistration.count({ where }),
    db.eventRegistration.count({ where: { ...where, status: RegistrationStatus.CHECKED_IN } }),
  ])
  await db.eventAuditLog.create({
    data: {
      eventId: event.id,
      actorId: session.user.id,
      action: "PRINT_ATTENDEE_LIST",
      details: { search: search ?? null, status: status ?? null, rowCount: total },
    },
  })

  return (
    <main className="print-sheet mx-auto max-w-5xl px-4 py-8 text-foreground">
      <style>{`
        @page {
          margin: 16mm;
          @bottom-right {
            content: "Page " counter(page) " of " counter(pages);
            font-size: 9pt;
          }
        }
        @media print {
          body * { visibility: hidden !important; }
          .print-sheet, .print-sheet * { visibility: visible !important; }
          .print-sheet { position: absolute; inset: 0; width: 100%; max-width: none; padding: 0; color: #111; background: #fff; }
          .print-hidden { display: none !important; }
          .print-sheet tr { break-inside: avoid; }
          .print-sheet table { border-collapse: collapse; width: 100%; }
          .print-sheet th, .print-sheet td { border: 1px solid #444; padding: 6px; text-align: left; }
          .print-sheet th:first-child, .print-sheet td:first-child { width: 32px; }
          .print-sheet a { color: #111; text-decoration: none; }
          .print-sheet .print-heading { border-bottom: 2px solid #111; padding-bottom: 12px; }
          .print-sheet .print-heading p, .print-sheet .print-heading h1 { color: #111; }
        }
      `}</style>
      <div className="print-hidden mb-5 flex items-center justify-between">
        <Link href={`/admin/events/${event.id}`} className="text-sm font-medium text-primary underline">Back to event</Link>
        <PrintButton />
      </div>
      <header className="print-heading mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">The Green Alliance · attendee list</p>
        <h1 className="mt-2 text-2xl font-bold">{event.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{formatEventDate(event.startAt, event.endAt)}</p>
        <p className="mt-2 text-sm">Showing {total} attendee(s) · {checkedIn} checked in</p>
      </header>
      <table className="w-full text-sm">
        <thead><tr><th aria-label="Manual check-in"></th><th>Name</th><th>Email</th><th>Department / organization</th><th>Status</th></tr></thead>
        <tbody>
          {registrations.map((registration, index) => (
            <tr key={`${registration.email}-${index}`}>
              <td><input type="checkbox" aria-label={`Manual check-in for ${registration.name}`} /></td>
              <td>{registration.name}</td>
              <td>{registration.email}</td>
              <td>{registration.organization ?? ""}</td>
              <td>{registration.status.replace("_", " ")}</td>
            </tr>
          ))}
          {registrations.length === 0 ? <tr><td colSpan={5}>No registrations match these filters.</td></tr> : null}
        </tbody>
      </table>
    </main>
  )
}
