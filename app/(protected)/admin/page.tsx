import Link from "next/link"

import { HomepageStatsEditor } from "@/components/admin/HomepageStatsEditor"
import { db } from "@/lib/db"

export default async function AdminOverviewPage() {
  const [users, events, completedEvents, registrations, homepageStats] = await Promise.all([
    db.user.count(),
    db.event.count(),
    db.event.count({ where: { status: "COMPLETED" } }),
    db.eventRegistration.count(),
    db.homepageStats.findUnique({
      where: { id: "main" },
      select: { activeParticipants: true },
    }),
  ])

  return (
    <section className="mx-auto w-full max-w-5xl">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">Admin overview</h1>
      <p className="mt-2 text-sm text-muted-foreground">Review club activity and manage the content shown across the site.</p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Users</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{users}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">All events</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{events}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Events conducted</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{completedEvents}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Registrations</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{registrations}</p>
        </div>
      </div>

      <HomepageStatsEditor activeParticipants={homepageStats?.activeParticipants ?? null} />

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/admin/team" className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          Manage team
        </Link>
        <Link href="/admin/events" className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          Manage events
        </Link>
        <Link href="/admin/events/new" className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          Create event
        </Link>
        <Link href="/admin/qr-generator" className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          Generate a QR code
        </Link>
        <Link href="/admin/blog" className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          Manage blog
        </Link>
        <Link href="/admin/users" className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
          Manage users
        </Link>
      </div>
    </section>
  )
}
