"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { ArrowUpRight, Camera, MapPin } from "lucide-react"

import type { INatObservation } from "@/lib/types"
import {
  formatObservationDate,
  getMediumPhotoUrl,
  getObservationCommonName,
  getObservationScientificName,
} from "@/components/biodiversity/observation-utils"

export default function ObservationCard({
  observation,
}: {
  observation: INatObservation
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const imageUrl = getMediumPhotoUrl(observation.photos?.[0]?.url)
  const commonName = getObservationCommonName(observation)
  const observer = observation.user?.login
    ? `@${observation.user.login}`
    : "Community observer"

  return (
    <Link
      href={`/biodiversity/observations/${observation.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {imageUrl && !imageFailed ? (
          <Image
            src={imageUrl}
            alt={`${commonName} observation`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <Camera className="size-7 text-primary/60" aria-hidden />
            <span className="text-xs">No observation photo</span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full border border-border/70 bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur">
          {observation.quality_grade === "research"
            ? "Research grade"
            : observation.quality_grade === "needs_id"
              ? "Needs ID"
              : "Casual"}
        </span>
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur">
          View record <ArrowUpRight className="size-3" aria-hidden />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-1 text-base font-semibold text-foreground">
              {commonName}
            </h3>
            <p className="mt-1 line-clamp-1 text-sm italic text-muted-foreground">
              {getObservationScientificName(observation)}
            </p>
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 text-xs text-muted-foreground">
          <span>{formatObservationDate(observation.observed_on)}</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5 text-primary" aria-hidden />
            {observation.place_guess || "RV University"}
          </span>
          <span className="w-full truncate">Observed by {observer}</span>
        </div>
      </div>
    </Link>
  )
}
