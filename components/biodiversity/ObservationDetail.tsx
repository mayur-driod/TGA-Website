"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Camera,
  ExternalLink,
  Leaf,
  MapPin,
  Tag,
} from "lucide-react"

import BiodiversityMap from "@/components/biodiversity/ObservationMapLoader"
import { ErrorState, LoadingState } from "@/components/biodiversity/BiodiversityStates"
import {
  formatObservationDate,
  getLargePhotoUrl,
  getObservationCommonName,
  getObservationScientificName,
} from "@/components/biodiversity/observation-utils"
import type { INatObservation } from "@/lib/types"

type ApiError = {
  error?: string
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & ApiError

  if (!response.ok) {
    throw new Error(payload.error ?? "Could not load this observation. Try refreshing.")
  }

  return payload
}

function getCoordinates(location?: string | null) {
  if (!location) return null
  const [latitude, longitude] = location.split(",").map(Number)

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null
  }

  return { latitude, longitude }
}

function getTaxonomicBreadcrumb(observation: INatObservation) {
  const taxon = observation.taxon
  if (!taxon) return []

  const visibleRanks = new Set(["kingdom", "phylum", "class", "order", "family", "genus"])
  const ancestors = (taxon.ancestors ?? [])
    .filter((ancestor) => visibleRanks.has(ancestor.rank))
    .map((ancestor) => ancestor.name)

  if (!ancestors.includes(taxon.name)) ancestors.push(taxon.name)
  return [...new Set(ancestors)]
}

function getQualityLabel(qualityGrade: INatObservation["quality_grade"]) {
  switch (qualityGrade) {
    case "research":
      return "Research grade"
    case "needs_id":
      return "Needs identification"
    default:
      return "Casual observation"
  }
}

function getObservationTime(observation: INatObservation) {
  if (!observation.time_observed_at) return null

  const parsedDate = new Date(observation.time_observed_at)
  if (Number.isNaN(parsedDate.getTime())) return null

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: observation.observed_time_zone || undefined,
  }).format(parsedDate)
}

export default function ObservationDetail({
  observationId,
}: {
  observationId: number
}) {
  const [observation, setObservation] = useState<INatObservation | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPhotoId, setSelectedPhotoId] = useState<number | null>(null)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    fetch(`/api/biodiversity/inaturalist/observations/${observationId}`, {
      signal: controller.signal,
    })
      .then(readJson<INatObservation>)
      .then((data) => setObservation(data))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load this observation. Try refreshing."
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [observationId])

  const photos = observation?.photos ?? []
  const activePhoto = photos.find((photo) => photo.id === selectedPhotoId) ?? photos[0]

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-10 md:px-8 lg:px-12">
        <div className="h-5 w-32 animate-pulse rounded bg-muted" />
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="aspect-[4/3] animate-pulse rounded-2xl bg-muted" />
          <LoadingState label="observation details" />
        </div>
      </main>
    )
  }

  if (error || !observation) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-12 md:px-8 lg:px-12">
        <Link href="/biodiversity" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden />
          Back to biodiversity
        </Link>
        <ErrorState
          title="Observation unavailable"
          message={error ?? "Could not load this observation. Try refreshing."}
        />
      </main>
    )
  }

  const commonName = getObservationCommonName(observation)
  const scientificName = getObservationScientificName(observation)
  const coordinates = getCoordinates(observation.location)
  const observer = observation.user
  const avatarUrl = observer?.icon_url
  const tags = [...new Set([...(observation.tag_list ?? []), ...(observation.tags ?? [])])]
  const annotations = (observation.annotations ?? []).flatMap((annotation) => {
    const attribute =
      annotation.controlled_attribute?.label ??
      annotation.controlled_attribute?.name
    const value =
      annotation.controlled_value?.label ??
      annotation.controlled_value?.name

    return attribute && value ? [{ attribute, value }] : []
  })
  const taxonomy = getTaxonomicBreadcrumb(observation)
  const observedOn = observation.observed_on ?? observation.observed_on_string
  const observedTime = getObservationTime(observation)
  const qualityBadgeClass =
    observation.quality_grade === "research"
      ? "border-primary/25 bg-primary/10 text-primary"
      : observation.quality_grade === "needs_id"
        ? "border-accent bg-accent/50 text-accent-foreground"
        : "border-border bg-muted/60 text-muted-foreground"
  const observationUrl =
    observation.uri ?? `https://www.inaturalist.org/observations/${observation.id}`
  const mapQuery = coordinates
    ? `${coordinates.latitude},${coordinates.longitude}`
    : observation.place_guess || "RV University, Bengaluru"
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-10 lg:px-12">
      <Link
        href="/biodiversity"
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:bg-muted"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All campus observations
      </Link>

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-8">
        <div className="space-y-5">
          <section aria-label="Observation photographs" className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="relative aspect-[4/3] bg-muted">
              {activePhoto && failedPhotoUrl !== activePhoto.url ? (
                <Image
                  src={getLargePhotoUrl(activePhoto.url) ?? activePhoto.url}
                  alt={`${commonName} observed at ${observation.place_guess || "RV University"}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-contain"
                  onError={() => setFailedPhotoUrl(activePhoto.url)}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
                  <Camera className="size-9 text-primary/70" aria-hidden />
                  <p className="text-sm">
                    {activePhoto ? "This photo could not be loaded." : "No photos were added to this observation."}
                  </p>
                </div>
              )}
            </div>
            {activePhoto?.attribution ? (
              <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
                {activePhoto.attribution}
              </p>
            ) : null}
            {photos.length > 1 ? (
              <div className="flex gap-2 overflow-x-auto border-t border-border p-3">
                {photos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={(activePhoto?.id ?? photos[0]?.id) === photo.id}
                    onClick={() => setSelectedPhotoId(photo.id)}
                    className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary/40"
                  >
                    <Image
                      src={photo.url}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </section>

          <section className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground">Where it was observed</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {observation.place_guess || "RV University campus"}
                </p>
              </div>
              <MapPin className="size-5 text-primary" aria-hidden />
            </div>
            {coordinates ? (
              <>
                <BiodiversityMap
                  latitude={coordinates.latitude}
                  longitude={coordinates.longitude}
                  label={commonName}
                />
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Open coordinates in Google Maps <ExternalLink className="size-3.5" aria-hidden />
                </a>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-5">
                <p className="text-sm text-muted-foreground">
                  Precise coordinates are not available for this record.
                </p>
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  View location <ArrowUpRight className="size-4" aria-hidden />
                </a>
              </div>
            )}
          </section>
        </div>

        <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${qualityBadgeClass}`}>
              {getQualityLabel(observation.quality_grade)}
            </span>
            {observation.taxon?.iconic_taxon_name ? (
              <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
                {observation.taxon.iconic_taxon_name}
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            {commonName}
          </h1>
          <p className="mt-2 text-lg italic text-muted-foreground">{scientificName}</p>

          {taxonomy.length ? (
            <nav aria-label="Taxonomic classification" className="mt-5 flex flex-wrap items-center gap-1.5">
              {taxonomy.map((name, index) => (
                <span key={`${name}-${index}`} className="inline-flex items-center gap-1.5">
                  {index ? <span className="text-muted-foreground/60">/</span> : null}
                  <span className={index === taxonomy.length - 1 ? "text-xs font-medium text-foreground" : "text-xs text-muted-foreground"}>
                    {name}
                  </span>
                </span>
              ))}
            </nav>
          ) : null}

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background/70 p-3">
              <p className="text-xs text-muted-foreground">Observed</p>
              <p className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <CalendarDays className="size-4 text-primary" aria-hidden />
                <span>
                  {formatObservationDate(observedOn)}
                  {observedTime ? <span className="ml-1 text-muted-foreground">· {observedTime}</span> : null}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 p-3">
              <p className="text-xs text-muted-foreground">Location</p>
              <p className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="line-clamp-2">{observation.place_guess || "RV University"}</span>
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 p-3">
              <p className="text-xs text-muted-foreground">Community identifications</p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {typeof observation.identifications_count === "number"
                  ? observation.identifications_count.toLocaleString("en-IN")
                  : "Not available"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 p-3">
              <p className="text-xs text-muted-foreground">Location precision</p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {typeof observation.positional_accuracy === "number"
                  ? `About ${observation.positional_accuracy.toLocaleString("en-IN")} m`
                  : "Not shared"}
              </p>
            </div>
          </div>

          {observation.captive === true ? (
            <p className="mt-3 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              This record is marked as captive or cultivated on iNaturalist.
            </p>
          ) : null}

          {observer ? (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-background/70 p-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {avatarUrl && failedAvatarUrl !== avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt=""
                    fill
                    sizes="44px"
                    className="object-cover"
                    onError={() => setFailedAvatarUrl(avatarUrl)}
                  />
                ) : (
                  observer.login.slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">Observed by</p>
                <a
                  href={`https://www.inaturalist.org/people/${encodeURIComponent(observer.login)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-sm font-medium text-foreground hover:text-primary"
                >
                  {observer.name || observer.login}
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                </a>
              </div>
            </div>
          ) : null}

          {observation.description ? (
            <section className="mt-6 border-t border-border pt-5">
              <h2 className="text-sm font-semibold text-foreground">Observation notes</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {observation.description}
              </p>
            </section>
          ) : null}

          {annotations.length ? (
            <section className="mt-5">
              <h2 className="text-sm font-semibold text-foreground">Community annotations</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {annotations.map(({ attribute, value }) => (
                  <span
                    key={`${attribute}-${value}`}
                    className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground"
                  >
                    {attribute}: {value}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {observation.taxon?.conservation_status?.status_name ? (
            <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-foreground">
              <Leaf className="size-4 text-primary" aria-hidden />
              Conservation status:{" "}
              <span className="font-semibold">
                {observation.taxon.conservation_status.status_name}
              </span>
            </div>
          ) : null}

          {tags.length ? (
            <section className="mt-5">
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <Tag className="size-4 text-primary" aria-hidden />
                Tags
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          <a
            href={observationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 sm:w-auto"
          >
            View on iNaturalist
            <ArrowUpRight className="size-4" aria-hidden />
          </a>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Observation data, identifications, and photos are provided by
            iNaturalist contributors. Research grade is a community-data status,
            not a formal verification. Location precision follows the observer&apos;s
            privacy settings.
          </p>
        </article>
      </div>
    </main>
  )
}
