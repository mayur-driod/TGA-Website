"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import {
  ArrowDownRight,
  ArrowUpRight,
  Bird,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Leaf,
  Search,
  Users,
} from "lucide-react"

import EBirdSection from "@/components/biodiversity/EBirdSection"
import ObservationCard from "@/components/biodiversity/ObservationCard"
import { EmptyState, ErrorState, LoadingState } from "@/components/biodiversity/BiodiversityStates"
import SectionLabel from "@/components/common/SectionLabel"
import { INATURALIST_PROJECT_URL } from "@/lib/constants"
import type { INatObservation, INatStats } from "@/lib/types"
import { formatMonth } from "@/components/biodiversity/observation-utils"
import {
  BIRD_STICKER_REPOSITORY_URL,
  getBirdIllustrationUrl,
} from "@/lib/bird-illustrations"

const EBIRD_HOTSPOT_URL = "https://ebird.org/hotspot/L22401771"
const HERO_BIRD_ILLUSTRATION_URL = getBirdIllustrationUrl({
  order: "Coraciiformes",
  familySciName: "Alcedinidae",
  sciName: "Alcedo atthis",
})

type BiodiversityFilters = {
  q: string
  observer: string
  year: string
  iconic_taxon: string
  quality_grade: string
  page: number
}

type ObservationResponse = {
  totalResults: number
  observations: INatObservation[]
  page: number
  perPage: number
}

type ApiError = {
  error?: string
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & ApiError

  if (!response.ok) {
    throw new Error(payload.error ?? "Could not load biodiversity data. Try refreshing.")
  }

  return payload
}

function BiodiversityStats({
  stats,
  loading,
  error,
}: {
  stats: INatStats | null
  loading: boolean
  error: string | null
}) {
  if (loading) {
    return <LoadingState label="campus biodiversity statistics" />
  }

  if (error || !stats) {
    return (
      <ErrorState
        title="Project statistics are unavailable"
        message={error ?? "Could not load iNaturalist statistics. Try refreshing."}
      />
    )
  }

  const metrics = [
    { label: "Project observations", value: stats.totalObservations.toLocaleString("en-IN"), icon: Bird },
    { label: "Identified species", value: stats.totalSpecies.toLocaleString("en-IN"), icon: Leaf },
    { label: "Community observers", value: stats.totalObservers.toLocaleString("en-IN"), icon: Users },
  ]
  const maxGroupCount = Math.max(...stats.groupCounts.map((group) => group.count), 1)
  const maxMonthCount = Math.max(...stats.monthlyObservations.map((month) => month.count), 1)

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-border bg-card/90 p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{metric.label}</p>
              <metric.icon className="size-4 text-primary" aria-hidden />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr_1fr]">
        <section className="rounded-2xl border border-border bg-card/90 p-5">
          <SectionLabel>Taxonomic mix</SectionLabel>
          <h3 className="mt-2 text-lg font-semibold text-foreground">Life recorded</h3>
          {stats.groupCounts.length ? (
            <ul className="mt-4 space-y-3">
              {stats.groupCounts.map((group) => (
                <li key={group.name}>
                  <div className="mb-1 flex justify-between gap-3 text-xs">
                    <span className="text-foreground">{group.name}</span>
                    <span className="text-muted-foreground">{group.count.toLocaleString("en-IN")}</span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label={`${group.name}: ${group.count} observations`}
                  >
                    <div
                      className="h-full rounded-full bg-primary/75"
                      style={{ width: `${Math.max(4, (group.count / maxGroupCount) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No identified groups to chart yet.</p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card/90 p-5">
          <SectionLabel>Over time</SectionLabel>
          <h3 className="mt-2 text-lg font-semibold text-foreground">Monthly observations</h3>
          {stats.monthlyObservations.length ? (
            <div
              className="mt-5 grid h-36 grid-cols-6 items-end gap-2 sm:grid-cols-12"
              role="img"
              aria-label="Monthly iNaturalist observations for the last twelve months"
            >
              {stats.monthlyObservations.map((month) => (
                <div
                  key={month.date}
                  className="flex h-full flex-col items-center justify-end gap-2"
                  title={`${formatMonth(month.date)}: ${month.count} observations`}
                >
                  <div className="flex h-full w-full items-end">
                    <div
                      className="w-full rounded-t-md bg-primary/70"
                      style={{
                        height: `${Math.max(4, (month.count / maxMonthCount) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{formatMonth(month.date)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No monthly sightings to show yet.</p>
          )}
          {stats.monthlyObservations.length > 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Recent months may still be growing as observations are added.
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-border bg-card/90 p-5">
          <SectionLabel>Community</SectionLabel>
          <h3 className="mt-2 text-lg font-semibold text-foreground">Leading observers</h3>
          {stats.topObservers.length ? (
            <ol className="mt-3 divide-y divide-border">
              {stats.topObservers.map((observer, index) => (
                <li key={observer.user.id} className="flex items-center gap-3 py-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <a
                      href={`https://www.inaturalist.org/people/${encodeURIComponent(observer.user.login)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate text-sm font-medium text-foreground hover:text-primary"
                    >
                      {observer.user.name || observer.user.login}
                    </a>
                    <p className="text-xs text-muted-foreground">
                      {observer.observation_count.toLocaleString("en-IN")} observations ·{" "}
                      {observer.species_count.toLocaleString("en-IN")} species
                    </p>
                  </div>
                  <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden />
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">Observer totals are not available yet.</p>
          )}
        </section>
      </div>
    </div>
  )
}

export default function BiodiversityExplorer({
  initialFilters,
}: {
  initialFilters: BiodiversityFilters
}) {
  const router = useRouter()
  const [stats, setStats] = useState<INatStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [observationData, setObservationData] = useState<ObservationResponse | null>(null)
  const [observationsLoading, setObservationsLoading] = useState(true)
  const [observationsError, setObservationsError] = useState<string | null>(null)

  const listQuery = useMemo(() => {
    const params = new URLSearchParams({
      page: String(initialFilters.page),
      per_page: "24",
    })
    if (initialFilters.q) params.set("q", initialFilters.q)
    if (initialFilters.observer) params.set("observer", initialFilters.observer)
    if (initialFilters.year) params.set("year", initialFilters.year)
    if (initialFilters.iconic_taxon) params.set("iconic_taxon", initialFilters.iconic_taxon)
    if (initialFilters.quality_grade) params.set("quality_grade", initialFilters.quality_grade)
    return params.toString()
  }, [
    initialFilters.iconic_taxon,
    initialFilters.observer,
    initialFilters.page,
    initialFilters.q,
    initialFilters.quality_grade,
    initialFilters.year,
  ])

  useEffect(() => {
    const controller = new AbortController()

    fetch("/api/biodiversity/inaturalist/stats", { signal: controller.signal })
      .then(readJson<INatStats>)
      .then((data) => setStats(data))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setStatsError(
            error instanceof Error
              ? error.message
              : "Could not load iNaturalist statistics. Try refreshing."
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setStatsLoading(false)
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    fetch(`/api/biodiversity/inaturalist/observations?${listQuery}`, {
      signal: controller.signal,
    })
      .then(readJson<ObservationResponse>)
      .then((data) => setObservationData(data))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setObservationsError(
            error instanceof Error
              ? error.message
              : "Could not load observations. Try refreshing."
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setObservationsLoading(false)
      })

    return () => controller.abort()
  }, [listQuery])

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const params = new URLSearchParams()

    for (const key of ["q", "observer", "year", "iconic_taxon", "quality_grade"]) {
      const value = String(formData.get(key) ?? "").trim()
      if (value) params.set(key, value)
    }

    const query = params.toString()
    router.push(query ? `/biodiversity?${query}` : "/biodiversity", { scroll: false })
  }

  function goToPage(page: number) {
    const params = new URLSearchParams(listQuery)
    params.set("page", String(page))
    router.push(`/biodiversity?${params.toString()}`, { scroll: false })
  }

  const totalPages = observationData
    ? Math.max(1, Math.ceil(observationData.totalResults / observationData.perPage))
    : 1

  return (
    <main>
      <section className="relative overflow-hidden border-b border-border bg-primary/5 px-4 py-12 md:px-8 md:py-16 lg:px-12">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <SectionLabel>Campus field notes</SectionLabel>
            <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-foreground md:text-5xl">
              Biodiversity at RV University
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              A living record of the birds, insects, plants, and other wildlife
              observed across our campus by the community.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={INATURALIST_PROJECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                Explore the iNaturalist project <ArrowUpRight className="size-4" aria-hidden />
              </a>
              <a
                href={EBIRD_HOTSPOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                Visit the eBird hotspot <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </div>
          </div>

          <figure className="mx-auto w-44 text-center sm:w-56 md:mx-0">
            <div className="relative mx-auto aspect-square w-full">
              {HERO_BIRD_ILLUSTRATION_URL ? (
                <Image
                  src={HERO_BIRD_ILLUSTRATION_URL}
                  alt="AI-generated sticker illustration of a Common Kingfisher"
                  fill
                  priority
                  sizes="(max-width: 640px) 176px, 224px"
                  className="object-contain drop-shadow-lg"
                />
              ) : (
                <Bird className="size-full p-10 text-primary/55" aria-hidden />
              )}
            </div>
            <figcaption className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Illustration: Huashu,{" "}
              <a
                href={BIRD_STICKER_REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline-offset-2 hover:underline"
              >
                huashu-bird-sticker
              </a>{" "}
              · CC BY 4.0. AI-generated artwork, not a field photograph.
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl space-y-12 px-4 py-10 md:px-8 md:py-14 lg:px-12">
        <section aria-labelledby="project-overview-heading">
          <div className="mb-5">
            <SectionLabel>iNaturalist · Wildlife of RV University</SectionLabel>
            <h2
              id="project-overview-heading"
              className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl"
            >
              The campus, observed
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Live project records reveal what has been noticed, identified, and
              shared by observers at RV University.
            </p>
          </div>
          <BiodiversityStats stats={stats} loading={statsLoading} error={statsError} />
        </section>

        <section aria-labelledby="observations-heading">
          <div className="mb-5">
            <SectionLabel>Explore the records</SectionLabel>
            <h2
              id="observations-heading"
              className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl"
            >
              Campus observations
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Search by species or observer, then narrow the list by year, group,
              or identification status.
            </p>
          </div>

          <form
            key={listQuery}
            onSubmit={applyFilters}
            className="grid gap-3 rounded-2xl border border-border bg-card/90 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6"
          >
            <label className="sm:col-span-2 lg:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-foreground">Species search</span>
              <span className="relative block">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  type="search"
                  name="q"
                  defaultValue={initialFilters.q}
                  placeholder="e.g. Indian Pitta"
                  className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </span>
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-medium text-foreground">Observer</span>
              <input
                name="observer"
                defaultValue={initialFilters.observer}
                placeholder="iNaturalist username"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-medium text-foreground">Year</span>
              <span className="relative block">
                <CalendarDays className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  type="number"
                  name="year"
                  min="1900"
                  max={new Date().getFullYear()}
                  defaultValue={initialFilters.year}
                  placeholder="Any year"
                  className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </span>
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-medium text-foreground">Life group</span>
              <select
                name="iconic_taxon"
                defaultValue={initialFilters.iconic_taxon}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All groups</option>
                <option value="Aves">Birds</option>
                <option value="Insecta">Insects</option>
                <option value="Plantae">Plants</option>
                <option value="Mammalia">Mammals</option>
                <option value="Reptilia">Reptiles</option>
                <option value="Amphibia">Amphibians</option>
                <option value="Mollusca">Molluscs</option>
                <option value="Fungi">Fungi</option>
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-medium text-foreground">Identification</span>
              <select
                name="quality_grade"
                defaultValue={initialFilters.quality_grade}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Any status</option>
                <option value="research">Research grade</option>
                <option value="needs_id">Needs ID</option>
                <option value="casual">Casual</option>
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-6">
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                <Search className="size-4" aria-hidden />
                Apply filters
              </button>
              <button
                type="button"
                onClick={() => router.push("/biodiversity", { scroll: false })}
                className="h-10 rounded-lg border border-border px-4 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                Clear filters
              </button>
              <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden />
                Results update the page URL
              </span>
            </div>
          </form>

          <div className="mt-5">
            {observationsLoading ? (
              <LoadingState label="campus observations" />
            ) : observationsError ? (
              <ErrorState
                title="Could not load observations"
                message={observationsError}
              />
            ) : observationData?.observations.length ? (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    Showing{" "}
                    <span className="font-medium text-foreground">
                      {observationData.totalResults.toLocaleString("en-IN")}
                    </span>{" "}
                    matching project records
                  </p>
                  <a
                    href={INATURALIST_PROJECT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Data and identifications by iNaturalist contributors
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {observationData.observations.map((observation) => (
                    <ObservationCard key={observation.id} observation={observation} />
                  ))}
                </div>
                <nav
                  aria-label="Observation pages"
                  className="mt-6 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    disabled={initialFilters.page <= 1}
                    onClick={() => goToPage(initialFilters.page - 1)}
                    className="inline-flex h-10 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="size-4" aria-hidden />
                    Previous
                  </button>
                  <span className="text-xs text-muted-foreground">
                    Page {initialFilters.page} of {totalPages.toLocaleString("en-IN")}
                  </span>
                  <button
                    type="button"
                    disabled={initialFilters.page >= totalPages}
                    onClick={() => goToPage(initialFilters.page + 1)}
                    className="inline-flex h-10 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                    <ChevronRight className="size-4" aria-hidden />
                  </button>
                </nav>
              </>
            ) : (
              <EmptyState message="No observations match your filters. Try broadening your search." />
            )}
          </div>
        </section>

        <EBirdSection />

        <section
          aria-labelledby="phase-two-heading"
          className="overflow-hidden rounded-3xl border border-primary/15 bg-linear-to-br from-primary/8 via-background to-secondary/35 p-6 sm:p-8"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <SectionLabel>Phase 2 · in development</SectionLabel>
              <h2
                id="phase-two-heading"
                className="mt-2 text-2xl font-semibold tracking-tight text-foreground"
              >
                A deeper biodiversity assessment
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Campus transects, habitat surveys, and systematic flora and fauna
                assessments are planned for a future phase. This section will
                grow when the survey methods and data sources are finalised.
              </p>
            </div>
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ArrowDownRight className="size-7" aria-hidden />
            </div>
          </div>
        </section>

        <p className="text-center text-xs text-muted-foreground">
          Observation records are supplied by iNaturalist community contributors.
          Illustrations are labelled separately and are not observation evidence.
        </p>
      </div>
    </main>
  )
}
