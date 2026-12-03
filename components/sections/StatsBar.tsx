import { Suspense } from "react"

import AnimatedCounter from "@/components/common/AnimatedCounter"
import { PARTNERS } from "@/lib/constants"
import { db } from "@/lib/db"
import { getINaturalistStats } from "@/lib/biodiversity-api"

type HomeStat = {
  label: string
  value: number | null
  suffix?: string
}

function StatsGrid({ stats }: { stats: HomeStat[] }) {
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-2 divide-x divide-y divide-border/70 border border-border/70 md:grid-cols-4 md:divide-y-0">
      {stats.map((stat) => (
        <div key={stat.label} className="flex min-h-24 flex-col items-center justify-center gap-1 px-2 py-5 text-center sm:px-3 md:px-4 md:py-6">
          <p className="text-2xl font-medium text-forest-600 sm:text-3xl">
            {stat.value === null ? (
              <span aria-label={`${stat.label} not available`}>—</span>
            ) : (
              <AnimatedCounter value={stat.value} suffix={stat.suffix} />
            )}
          </p>
          <p className="text-xs text-muted-foreground sm:text-sm">{stat.label}</p>
        </div>
      ))}
    </div>
  )
}

async function StatsBarContent() {
  const [participantsResult, eventsResult, biodiversityResult] =
    await Promise.allSettled([
      db.homepageStats.findUnique({
        where: { id: "main" },
        select: { activeParticipants: true },
      }),
      db.event.count({ where: { status: "COMPLETED" } }),
      getINaturalistStats(),
    ])

  if (participantsResult.status === "rejected") {
    console.error("[homepage] active participant count could not be loaded", participantsResult.reason)
  }
  if (eventsResult.status === "rejected") {
    console.error("[homepage] completed event count could not be loaded", eventsResult.reason)
  }
  if (biodiversityResult.status === "rejected") {
    console.error("[homepage] iNaturalist species count could not be loaded", biodiversityResult.reason)
  }

  const stats: HomeStat[] = [
    {
      label: "Active participants",
      value:
        participantsResult.status === "fulfilled"
          ? participantsResult.value?.activeParticipants ?? null
          : null,
    },
    {
      label: "Events conducted",
      value: eventsResult.status === "fulfilled" ? eventsResult.value : null,
    },
    {
      label: "Species documented",
      value:
        biodiversityResult.status === "fulfilled"
          ? biodiversityResult.value.totalSpecies
          : null,
    },
    { label: "Core partner organisations", value: PARTNERS.length },
  ]

  return <StatsGrid stats={stats} />
}

function StatsBarFallback() {
  return (
    <StatsGrid
      stats={[
        { label: "Active participants", value: null },
        { label: "Events conducted", value: null },
        { label: "Species documented", value: null },
        { label: "Core partner organisations", value: PARTNERS.length },
      ]}
    />
  )
}

export default function StatsBar() {
  return (
    <section className="border-y border-border/80 bg-background px-4 py-7 sm:py-8 md:px-8 lg:px-12">
      <Suspense fallback={<StatsBarFallback />}>
        <StatsBarContent />
      </Suspense>
    </section>
  )
}
