"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"

type ObservationTileProps = {
  observationId: number
  commonName: string
  scientificName: string
  observedDate: string
  reporterName: string
  placeGuess: string
  qualityLabel: string
  imageUrl: string | null
}

export default function ObservationTile({
  observationId,
  commonName,
  scientificName,
  observedDate,
  reporterName,
  placeGuess,
  qualityLabel,
  imageUrl,
}: ObservationTileProps) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <Link
      href={`/biodiversity/observations/${observationId}`}
      aria-label={`${commonName}, ${qualityLabel}, observed ${observedDate} by ${reporterName}. View observation details.`}
      className="group relative flex min-h-72 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {imageUrl && !imageFailed ? (
          <Image
            src={imageUrl}
            alt={`${commonName} observation`}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 22vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-primary/5 px-3 text-center text-muted-foreground">
            <p className="text-xs font-medium">No photo supplied</p>
            <p className="mt-1 text-[10px]">Observation details still available</p>
          </div>
        )}
        <span className="absolute left-2 top-2 rounded-full border border-border/70 bg-background/90 px-2 py-1 text-[10px] font-medium text-foreground backdrop-blur">
          {qualityLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p className="line-clamp-1 text-sm font-semibold text-foreground">{commonName}</p>
        <p className="mt-0.5 line-clamp-1 text-xs italic text-muted-foreground">{scientificName}</p>
        <div className="mt-auto space-y-1.5 pt-3 text-[10px] leading-snug text-muted-foreground sm:text-[11px]">
          <p>{observedDate} · {placeGuess}</p>
          <p className="line-clamp-1">Observed by {reporterName}</p>
        </div>
      </div>
    </Link>
  )
}
