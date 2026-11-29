"use client"

import dynamic from "next/dynamic"

const ObservationMap = dynamic(
  () => import("@/components/biodiversity/ObservationMap"),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex h-72 items-center justify-center rounded-2xl border border-border bg-muted/50 text-sm text-muted-foreground sm:h-80"
      >
        Loading campus map…
      </div>
    ),
  }
)

export default ObservationMap
