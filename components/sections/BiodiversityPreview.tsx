import Link from "next/link"
import { Suspense } from "react"
import { ArrowUpRight, Bird, Camera, Users } from "lucide-react"

import SectionLabel from "@/components/common/SectionLabel"
import ObservationTile from "@/components/sections/ObservationTile"
import {
  formatObservationDate,
  getMediumPhotoUrl,
  getObservationCommonName,
  getObservationScientificName,
} from "@/components/biodiversity/observation-utils"
import { INATURALIST_PROJECT_URL } from "@/lib/constants"
import { fetchINaturalist, getINaturalistStats } from "@/lib/biodiversity-api"
import type { INatObservation, INatStats } from "@/lib/types"

const INATURALIST_API_DOCS_URL = "https://api.inaturalist.org/v1/docs/"

type INaturalistObservationResponse = {
  total_results: number
  results: INatObservation[]
}

type ObservationCardData = {
  id: number
  commonName: string
  scientificName: string
  observedDate: string
  reporterName: string
  imageUrl: string | null
  placeGuess: string
  qualityGrade: INatObservation["quality_grade"]
}

type BiodiversityPreviewData = {
  stats: INatStats
  observations: ObservationCardData[]
}

async function getBiodiversityPreviewData(): Promise<
  { data: BiodiversityPreviewData; error: null } | { data: null; error: string }
> {
  try {
    const observationParams = new URLSearchParams({
      per_page: "6",
      order_by: "observed_on",
      order: "desc",
    })
    const [stats, observations] = await Promise.all([
      getINaturalistStats(),
      fetchINaturalist<INaturalistObservationResponse>(
        "observations",
        observationParams,
        3_600
      ),
    ])

    return {
      data: {
        stats,
        observations: observations.results.map((observation) => ({
          id: observation.id,
          commonName: getObservationCommonName(observation),
          scientificName: getObservationScientificName(observation),
          observedDate: formatObservationDate(
            observation.observed_on ?? observation.observed_on_string
          ),
          reporterName:
            observation.user?.name ||
            (observation.user?.login ? `@${observation.user.login}` : "Community observer"),
          imageUrl: getMediumPhotoUrl(observation.photos?.[0]?.url),
          placeGuess: observation.place_guess || "RV University",
          qualityGrade: observation.quality_grade,
        })),
      },
      error: null,
    }
  } catch (error) {
    console.error("[biodiversity] homepage preview request failed", error)
    return {
      data: null,
      error: "Live iNaturalist data is temporarily unavailable.",
    }
  }
}

function BiodiversityPreviewSkeleton() {
  return (
    <section className="px-4 py-14 md:px-8 md:py-16 lg:px-12">
      <div className="mx-auto grid w-full max-w-7xl gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-5 w-full animate-pulse rounded bg-muted" />
          <div className="grid grid-cols-3 gap-3 pt-3">
            {[...Array.from({ length: 3 })].map((_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-2xl border border-border bg-card" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[...Array.from({ length: 6 })].map((_, index) => (
            <div key={index} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      </div>
    </section>
  )
}

function getQualityLabel(qualityGrade: INatObservation["quality_grade"]) {
  switch (qualityGrade) {
    case "research":
      return "Research grade"
    case "needs_id":
      return "Needs ID"
    default:
      return "Casual"
  }
}

async function BiodiversityPreviewContent() {
  const response = await getBiodiversityPreviewData()

  if (response.error || !response.data) {
    return (
      <section className="px-4 py-14 md:px-8 md:py-16 lg:px-12">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl border border-border bg-card/90 p-6 shadow-sm sm:p-8">
          <SectionLabel>Campus biodiversity</SectionLabel>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Every observation adds to the picture
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {response.error} You can still browse the full campus archive on iNaturalist.
          </p>
          <div className="mt-5 flex flex-wrap gap-4">
            <Link href="/biodiversity" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Explore campus biodiversity <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <a
              href={INATURALIST_PROJECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Open iNaturalist project <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>
        </div>
      </section>
    )
  }

  const { stats, observations } = response.data
  const metrics = [
    { label: "Project observations", value: stats.totalObservations, icon: Bird },
    { label: "Identified species", value: stats.totalSpecies, icon: Camera },
    { label: "Community observers", value: stats.totalObservers, icon: Users },
  ]

  return (
    <section className="px-4 py-14 md:px-8 md:py-16 lg:px-12">
      <div className="mx-auto grid w-full max-w-7xl items-start gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
        <div>
          <SectionLabel>Campus biodiversity · iNaturalist</SectionLabel>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            A living record of campus nature
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            Explore community observations from the Wildlife of RV University
            project. Every count below comes from the full project archive—not
            just the latest photo sample.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="min-w-0 rounded-2xl border border-border bg-card/90 p-3 shadow-sm sm:p-4"
              >
                <metric.icon className="size-4 text-primary" aria-hidden />
                <p className="mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {metric.value.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>

          {stats.groupCounts.length > 0 ? (
            <div className="mt-5 rounded-2xl border border-border bg-background/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Most observed life groups
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {stats.groupCounts.slice(0, 5).map((group) => (
                  <span
                    key={group.name}
                    className="rounded-full border border-border bg-card px-3 py-1 text-xs text-foreground"
                  >
                    {group.name} · {group.count.toLocaleString("en-IN")} records
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link
              href="/biodiversity"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Explore {stats.totalObservations.toLocaleString("en-IN")} observations
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <a
              href={INATURALIST_PROJECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-primary hover:underline"
            >
              Open project on iNaturalist
            </a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Project totals are cached for up to 24 hours. Recent records are
            community-submitted and may be updated as identifications change.
          </p>
        </div>

        <div>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-foreground">Latest field notes</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Select a record to open its full observation detail.
              </p>
            </div>
            <Link href="/biodiversity" className="shrink-0 text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          {observations.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {observations.map((observation) => (
                <ObservationTile
                  key={observation.id}
                  observationId={observation.id}
                  commonName={observation.commonName}
                  scientificName={observation.scientificName}
                  observedDate={observation.observedDate}
                  reporterName={observation.reporterName}
                  placeGuess={observation.placeGuess}
                  qualityLabel={getQualityLabel(observation.qualityGrade)}
                  imageUrl={observation.imageUrl}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-52 items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-5 text-center text-sm text-muted-foreground">
              New campus observations will appear here as community members add them.
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Observation data and photographs: iNaturalist contributors ·{" "}
            <a
              href={INATURALIST_API_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              API documentation
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}

export default function BiodiversityPreview() {
  return (
    <Suspense fallback={<BiodiversityPreviewSkeleton />}>
      <BiodiversityPreviewContent />
    </Suspense>
  )
}
