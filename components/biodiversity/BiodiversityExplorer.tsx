"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Bird,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Leaf,
  Medal,
  Search,
  Users,
} from "lucide-react"

import EBirdSection from "@/components/biodiversity/EBirdSection"
import ObservationCard from "@/components/biodiversity/ObservationCard"
import { EmptyState, ErrorState, LoadingState } from "@/components/biodiversity/BiodiversityStates"
import SectionLabel from "@/components/common/SectionLabel"
import { INATURALIST_PROJECT_URL } from "@/lib/constants"
import type { INatObservation, INatObserver, INatStats } from "@/lib/types"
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

function getObserverInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "?"
  )
}

function ObserverAvatar({
  observer,
  size = "size-14",
}: {
  observer: INatObserver["user"]
  size?: "size-11" | "size-14" | "size-16"
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const name = observer.name || observer.login

  return (
    <div
      className={`relative ${size} shrink-0 overflow-hidden rounded-full border border-border bg-muted`}
    >
      {observer.icon_url && !imageFailed ? (
        <Image
          src={observer.icon_url}
          alt=""
          fill
          sizes={size === "size-16" ? "64px" : "56px"}
          className="object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="flex size-full items-center justify-center bg-primary/10 text-sm font-semibold text-primary">
          {getObserverInitials(name)}
        </span>
      )}
    </div>
  )
}

function LeaderboardCard({
  observer,
  rank,
}: {
  observer: INatObserver
  rank: number
}) {
  const name = observer.user.name || observer.user.login
  const placeStyles =
    rank === 1
      ? {
          avatarRing: "ring-primary/25",
          block: "h-24 border-primary/25 bg-primary/20 text-primary sm:h-32",
          value: "text-primary",
        }
      : rank === 2
        ? {
            avatarRing: "ring-secondary/70",
            block: "h-20 border-secondary bg-secondary/70 text-secondary-foreground sm:h-24",
            value: "text-secondary-foreground",
          }
        : {
            avatarRing: "ring-border",
            block: "h-16 border-border bg-muted text-muted-foreground sm:h-20",
            value: "text-muted-foreground",
          }

  return (
    <li
      aria-label={`Rank ${rank}: ${name}, ${observer.observation_count.toLocaleString("en-IN")} observations`}
      className={`relative flex min-w-0 flex-1 flex-col items-center text-center ${
        rank === 1 ? "order-2 -translate-y-3" : rank === 2 ? "order-1" : "order-3"
      }`}
    >
      <div className={`relative rounded-full p-1.5 ring-4 ${placeStyles.avatarRing}`}>
        <ObserverAvatar observer={observer.user} size={rank === 1 ? "size-16" : "size-14"} />
        <span className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-background bg-card shadow-sm">
          {rank === 1 ? (
            <Crown className={`size-4 ${placeStyles.value}`} aria-hidden />
          ) : rank === 2 ? (
            <Medal className={`size-4 ${placeStyles.value}`} aria-hidden />
          ) : (
            <Award className={`size-4 ${placeStyles.value}`} aria-hidden />
          )}
        </span>
      </div>
      <a
        href={`https://www.inaturalist.org/people/${encodeURIComponent(observer.user.login)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex max-w-full items-center justify-center gap-1 text-sm font-semibold text-foreground hover:text-primary"
        title={name}
      >
        <span className="max-w-32 truncate">{name}</span>
        <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </a>
      <span className={`mt-1 text-sm font-semibold tabular-nums ${placeStyles.value}`}>
        {observer.observation_count.toLocaleString("en-IN")}
      </span>
      <span className="text-xs text-muted-foreground">
        observations · {observer.species_count.toLocaleString("en-IN")} species
      </span>
      <div
        aria-hidden="true"
        className={`mt-3 w-full max-w-40 rounded-t-xl border border-b-0 ${placeStyles.block}`}
      >
        <span className="flex h-8 items-center justify-center text-lg font-bold tabular-nums">
          {rank}
        </span>
      </div>
    </li>
  )
}

function MobileChampionCard({ observer }: { observer: INatObserver }) {
  const name = observer.user.name || observer.user.login

  return (
    <li className="rounded-3xl border border-primary/25 bg-linear-to-br from-primary/10 via-card to-accent/40 p-4 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="rounded-full bg-primary/15 p-1">
            <ObserverAvatar observer={observer.user} size="size-16" />
          </div>
          <span className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground">
            <Crown className="size-3.5" aria-hidden />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
            <Crown className="size-3" aria-hidden />
            Campus leader
          </p>
          <a
            href={`https://www.inaturalist.org/people/${encodeURIComponent(observer.user.login)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-1 text-lg font-semibold text-foreground hover:text-primary"
          >
            <span className="truncate">{name}</span>
            <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          </a>
          <p className="truncate text-sm text-muted-foreground">@{observer.user.login}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-background/80 px-3 py-2">
          <p className="text-lg font-semibold tabular-nums text-foreground">
            {observer.observation_count.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-muted-foreground">Observations</p>
        </div>
        <div className="rounded-2xl bg-background/80 px-3 py-2">
          <p className="text-lg font-semibold tabular-nums text-foreground">
            {observer.species_count.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-muted-foreground">Species</p>
        </div>
      </div>
    </li>
  )
}

function MobileLeaderboardCard({
  observer,
  rank,
}: {
  observer: INatObserver
  rank: 2 | 3
}) {
  const name = observer.user.name || observer.user.login
  const isRunnerUp = rank === 2

  return (
    <li
      className={`rounded-2xl border p-3 ${
        isRunnerUp ? "border-secondary bg-secondary/40" : "border-border bg-card"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-background/80 px-2.5 py-1 text-xs font-semibold text-foreground">
          {isRunnerUp ? (
            <Medal className="size-3.5 text-primary" aria-hidden />
          ) : (
            <Award className="size-3.5 text-muted-foreground" aria-hidden />
          )}
          {rank === 2 ? "2nd" : "3rd"}
        </span>
        <ObserverAvatar observer={observer.user} size="size-11" />
      </div>
      <a
        href={`https://www.inaturalist.org/people/${encodeURIComponent(observer.user.login)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex min-h-10 items-start gap-1 text-sm font-semibold text-foreground hover:text-primary"
      >
        <span className="line-clamp-2 min-w-0">{name}</span>
        <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </a>
      <p className="mt-2 text-xs text-muted-foreground">
        <span className="font-semibold tabular-nums text-foreground">
          {observer.observation_count.toLocaleString("en-IN")}
        </span>{" "}
        observations
      </p>
      <p className="text-xs text-muted-foreground">
        <span className="font-semibold tabular-nums text-foreground">
          {observer.species_count.toLocaleString("en-IN")}
        </span>{" "}
        species
      </p>
    </li>
  )
}

function LeaderboardRow({
  observer,
  rank,
}: {
  observer: INatObserver
  rank: number
}) {
  const name = observer.user.name || observer.user.login

  return (
    <li className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background/80 p-3">
      <span className="w-7 shrink-0 text-center text-xs font-semibold tabular-nums text-muted-foreground">
        {rank}
      </span>
      <ObserverAvatar observer={observer.user} size="size-11" />
      <div className="min-w-0 flex-1">
        <a
          href={`https://www.inaturalist.org/people/${encodeURIComponent(observer.user.login)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block truncate text-sm font-medium text-foreground hover:text-primary"
        >
          {name}
        </a>
        <p className="truncate text-xs text-muted-foreground">
          @{observer.user.login}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold tabular-nums text-foreground">
          {observer.observation_count.toLocaleString("en-IN")}
        </p>
        <p className="text-[10px] text-muted-foreground">observations</p>
      </div>
    </li>
  )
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

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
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

      </div>

      <section className="relative isolate overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/8 via-card to-secondary/60 p-5 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full bg-accent/50 blur-3xl" />
        <div className="relative">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <SectionLabel>Community leaderboard</SectionLabel>
              <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                The campus field-notes podium
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Meet the observers leading the iNaturalist project. Every
                sighting adds another clue to our shared campus field guide.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full border border-border bg-background/80 px-3 py-2 text-xs font-medium text-foreground sm:self-auto">
              <Users className="size-4 text-primary" aria-hidden />
              {stats.totalObservers.toLocaleString("en-IN")} project observers
            </div>
          </div>

          {stats.topObservers.length ? (
            <>
              <ol
                aria-label="Leading iNaturalist project observer"
                className="mx-auto mt-6 grid max-w-2xl gap-3 md:hidden"
              >
                <MobileChampionCard observer={stats.topObservers[0]} />
              </ol>
              {stats.topObservers.length > 1 ? (
                <ol
                  aria-label="Second and third place iNaturalist project observers"
                  start={2}
                  className="mx-auto mt-3 grid max-w-2xl grid-cols-2 gap-3 md:hidden"
                >
                  {stats.topObservers.slice(1, 3).map((observer, index) => (
                    <MobileLeaderboardCard
                      key={observer.user.id}
                      observer={observer}
                      rank={index === 0 ? 2 : 3}
                    />
                  ))}
                </ol>
              ) : null}
              <ol
                aria-label="Top three iNaturalist project observers"
                className="mx-auto mt-8 hidden max-w-5xl grid-cols-3 items-end gap-4 md:grid"
              >
                {stats.topObservers.slice(0, 3).map((observer, index) => (
                  <LeaderboardCard
                    key={observer.user.id}
                    observer={observer}
                    rank={index + 1}
                  />
                ))}
              </ol>
              <div
                aria-hidden="true"
                className="mx-auto -mt-px hidden h-3 max-w-5xl rounded-b-lg border border-border bg-secondary/70 shadow-inner md:block"
              />
              {stats.topObservers.length > 3 ? (
                <>
                  <div className="mx-auto mt-6 flex max-w-5xl items-center gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      Also on the board
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <ol
                    start={4}
                    className="mx-auto mt-3 grid max-w-5xl gap-2 sm:grid-cols-2 xl:grid-cols-3"
                  >
                    {stats.topObservers.slice(3).map((observer, index) => (
                      <LeaderboardRow
                        key={observer.user.id}
                        observer={observer}
                        rank={index + 4}
                      />
                    ))}
                  </ol>
                </>
              ) : null}
            </>
          ) : (
            <p className="mt-5 rounded-2xl border border-border bg-background/70 p-4 text-sm text-muted-foreground">
              Observer totals are not available yet.
            </p>
          )}

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Rankings reflect observations in this project, not expertise or
            identification quality. Every thoughtful contribution matters.
          </p>
        </div>
      </section>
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
    <main className="overflow-hidden">
      <section className="relative isolate overflow-hidden border-b border-border bg-linear-to-br from-primary/8 via-background to-secondary/60 px-4 py-12 md:px-8 md:py-16 lg:px-12">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 size-64 rounded-full bg-accent/50 blur-3xl" />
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
              <Link
                href="/biodiversity/contribute"
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                Contribute to campus biodiversity
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
              <a
                href={INATURALIST_PROJECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-background/80 px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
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
