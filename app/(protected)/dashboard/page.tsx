import Link from "next/link"
import { redirect } from "next/navigation"

import { MyRegistrations } from "@/components/events/MyRegistrations"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"

export default async function DashboardPage() {
  const session = await auth()

  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/dashboard")
  }

  const email = session.user.email?.toLowerCase()
  const registrations = await db.eventRegistration.findMany({
    where: {
      OR: [
        { userId: session.user.id },
        ...(email ? [{ email }] : []),
      ],
    },
    select: {
      id: true,
      status: true,
      event: {
        select: {
          slug: true,
          title: true,
          startAt: true,
          endAt: true,
        },
      },
    },
    orderBy: { event: { startAt: "asc" } },
  })

  return (
    <section className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Welcome back, {session.user.name ?? "member"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Role: {session.user.role}</p>
        </div>
        <Link href="/events" className="text-sm font-medium text-primary hover:underline">Browse events</Link>
      </div>

      <div className="mt-8 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold text-foreground">My registrations</h2>
        <MyRegistrations registrations={registrations} />
      </div>
    </section>
  )
}
