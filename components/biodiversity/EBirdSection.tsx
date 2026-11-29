"use client"

import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import {
  ArrowUpRight,
  Bird,
  CalendarDays,
  ExternalLink,
  MapPin,
  Search,
  Sparkles,
  Users,
} from "lucide-react"

import BiodiversityMap from "@/components/biodiversity/ObservationMapLoader"
import { EmptyState, ErrorState, LoadingState } from "@/components/biodiversity/BiodiversityStates"
import SectionLabel from "@/components/common/SectionLabel"
import type { EBirdHotspot, EBirdObservation, EBirdSpecies } from "@/lib/types"
import {
  BIRD_STICKER_REPOSITORY_URL,
  getBirdIllustrationUrl,
} from "@/lib/bird-illustrations"

const EBIRD_HOTSPOT_URL = "https://ebird.org/hotspot/L22401771"

type ApiError = {
  error?: string
}

type ExplorerTab = "recent" | "notable" | "species"
type RecentWindow = 7 | 30
type RecentSort = "date" | "species" | "count"

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & ApiError

  if (!response.ok) {
    throw new Error(payload.error ?? "Could not load eBird data. Try refreshing.")
  }

  return payload
}

async function fetchJson<T>(path: string, signal: AbortSignal) {
  return readJson<T>(await fetch(path, { signal }))
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Could not load eBird data. Try refreshing."
}

function formatObservationDate(dateValue: string) {
  const parsedDate = new Date(dateValue.replace(" ", "T"))
  if (Number.isNaN(parsedDate.getTime())) return dateValue

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsedDate)
}

function observationTime(dateValue: string) {
  const parsedDate = new Date(dateValue.replace(" ", "T"))
  return Number.isNaN(parsedDate.getTime()) ? 0 : parsedDate.getTime()
}

function BirdIllustration({
  taxon,
  commonName,
  sizes,
}: {
  taxon?: EBirdSpecies
  commonName: string
  sizes: string
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const illustrationUrl = taxon ? getBirdIllustrationUrl(taxon) : null

  if (!illustrationUrl || imageFailed) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-primary/55">
        <Bird className="size-12" aria-hidden />
        <span className="text-[10px] text-muted-foreground">
          Sticker unavailable
        </span>
      </div>
    )
  }

  return (
    <Image
      src={illustrationUrl}
      alt={`AI-generated sticker illustration for ${commonName}`}
      fill
      sizes={sizes}
      className="object-contain p-3 transition-transform duration-300 group-hover:scale-105"
      onError={() => setImageFailed(true)}
    />
  )
}

function ObservationRecordCard({
  observation,
  taxon,
  familyName,
  notable = false,
}: {
  observation: EBirdObservation
  taxon?: EBirdSpecies
  familyName?: string
  notable?: boolean
}) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-secondary/60">
        <BirdIllustration
          taxon={taxon}
          commonName={observation.comName}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <span className="absolute left-3 top-3 rounded-full border border-border/70 bg-background/90 px-2.5 py-1 text-[10px] font-medium text-foreground backdrop-blur">
          {notable ? "Notable" : familyName || "Campus record"}
        </span>
        <span className="absolute bottom-3 right-3 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-medium text-foreground backdrop-blur">
          AI illustration
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div>
          <h3 className="line-clamp-1 text-base font-semibold text-foreground">
            {observation.comName}
          </h3>
          <p className="mt-1 line-clamp-1 text-xs italic text-muted-foreground">
            {observation.sciName}
          </p>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-muted-foreground">Observed</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {formatObservationDate(observation.obsDt)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Count</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {observation.howMany ?? "Presence only"}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3 mt-4">
          <span className="min-w-0 truncate text-xs text-muted-foreground">
            {observation.userDisplayName}
          </span>
          {observation.subId ? (
            <a
              href={`https://ebird.org/checklist/${encodeURIComponent(observation.subId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Checklist <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  )
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Bird
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/90 p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 text-primary" aria-hidden />
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{hint}</p>
    </div>
  )
}

export default function EBirdSection() {
  const [recent, setRecent] = useState<EBirdObservation[] | null>(null)
  const [notable, setNotable] = useState<EBirdObservation[] | null>(null)
  const [species, setSpecies] = useState<EBirdSpecies[] | null>(null)
  const [hotspot, setHotspot] = useState<EBirdHotspot | null>(null)
  const [recentLoading, setRecentLoading] = useState(true)
  const [notableLoading, setNotableLoading] = useState(true)
  const [speciesLoading, setSpeciesLoading] = useState(true)
  const [hotspotLoading, setHotspotLoading] = useState(true)
  const [recentError, setRecentError] = useState<string | null>(null)
  const [notableError, setNotableError] = useState<string | null>(null)
  const [speciesError, setSpeciesError] = useState<string | null>(null)
  const [hotspotError, setHotspotError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ExplorerTab>("recent")
  const [recentWindow, setRecentWindow] = useState<RecentWindow>(30)
  const [recentSort, setRecentSort] = useState<RecentSort>("date")
  const [referenceTime, setReferenceTime] = useState(0)
  const [search, setSearch] = useState("")
  const [familyFilter, setFamilyFilter] = useState("")

  useEffect(() => {
    const controller = new AbortController()

    async function loadData() {
      const [recentResult, notableResult, speciesResult, hotspotResult] =
        await Promise.allSettled([
          fetchJson<EBirdObservation[]>("/api/biodiversity/ebird/recent", controller.signal),
          fetchJson<EBirdObservation[]>("/api/biodiversity/ebird/notable", controller.signal),
          fetchJson<EBirdSpecies[]>("/api/biodiversity/ebird/species", controller.signal),
          fetchJson<EBirdHotspot>("/api/biodiversity/ebird/hotspot", controller.signal),
        ])

      if (controller.signal.aborted) return
      setReferenceTime(Date.now())

      if (recentResult.status === "fulfilled") setRecent(recentResult.value)
      else setRecentError(getErrorMessage(recentResult.reason))
      setRecentLoading(false)

      if (notableResult.status === "fulfilled") setNotable(notableResult.value)
      else setNotableError(getErrorMessage(notableResult.reason))
      setNotableLoading(false)

      if (speciesResult.status === "fulfilled") setSpecies(speciesResult.value)
      else setSpeciesError(getErrorMessage(speciesResult.reason))
      setSpeciesLoading(false)

      if (hotspotResult.status === "fulfilled") setHotspot(hotspotResult.value)
      else setHotspotError(getErrorMessage(hotspotResult.reason))
      setHotspotLoading(false)
    }

    void loadData()
    return () => controller.abort()
  }, [])

  const speciesByCode = useMemo(
    () => new Map((species ?? []).map((item) => [item.speciesCode, item])),
    [species]
  )

  const familyOptions = useMemo(
    () =>
      [...new Set((species ?? []).map((item) => item.familyComName).filter(Boolean))]
        .filter((family): family is string => Boolean(family))
        .sort((first, second) => first.localeCompare(second)),
    [species]
  )

  const recentInWindow = useMemo(() => {
    if (!referenceTime) return []

    const cutoff = referenceTime - recentWindow * 24 * 60 * 60 * 1000

    return (recent ?? []).filter((observation) => {
      const observedAt = observationTime(observation.obsDt)
      return observedAt >= cutoff && observedAt <= referenceTime + 24 * 60 * 60 * 1000
    })
  }, [recent, recentWindow, referenceTime])

  const filteredRecent = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    const filtered = recentInWindow.filter((observation) => {
      const taxon = speciesByCode.get(observation.speciesCode)
      const matchesQuery =
        !query ||
        `${observation.comName} ${observation.sciName} ${taxon?.familyComName ?? ""}`
          .toLocaleLowerCase()
          .includes(query)
      const matchesFamily =
        !familyFilter || taxon?.familyComName === familyFilter

      return matchesQuery && matchesFamily
    })

    return filtered.sort((first, second) => {
      if (recentSort === "species") return first.comName.localeCompare(second.comName)
      if (recentSort === "count") return (second.howMany ?? 0) - (first.howMany ?? 0)
      return observationTime(second.obsDt) - observationTime(first.obsDt)
    })
  }, [familyFilter, recentInWindow, recentSort, search, speciesByCode])

  const filteredNotable = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return (notable ?? []).filter((observation) => {
      const taxon = speciesByCode.get(observation.speciesCode)
      const matchesQuery =
        !query ||
        `${observation.comName} ${observation.sciName} ${taxon?.familyComName ?? ""}`
          .toLocaleLowerCase()
          .includes(query)
      const matchesFamily =
        !familyFilter || taxon?.familyComName === familyFilter

      return matchesQuery && matchesFamily
    })
  }, [familyFilter, notable, search, speciesByCode])

  const filteredSpecies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return (species ?? []).filter((item) => {
      const matchesQuery =
        !query ||
        `${item.comName} ${item.sciName} ${item.familyComName ?? ""}`
          .toLocaleLowerCase()
          .includes(query)
      const matchesFamily =
        !familyFilter || item.familyComName === familyFilter

      return matchesQuery && matchesFamily
    })
  }, [familyFilter, search, species])

  const checklistCount = new Set(
    recentInWindow.map((observation) => observation.subId).filter(Boolean)
  ).size
  const recentSpeciesCount = new Set(
    recentInWindow.map((observation) => observation.speciesCode)
  ).size
  const latestRecord = [...(recent ?? [])].sort(
    (first, second) => observationTime(second.obsDt) - observationTime(first.obsDt)
  )[0]
  const latestReportDate = hotspot?.latestObsDt ?? latestRecord?.obsDt
  const speciesCount = hotspot?.numSpeciesAllTime ?? species?.length ?? 0

  const dailyRecords = useMemo(() => {
    const counts = new Map<string, number>()
    for (const observation of recentInWindow) {
      const date = observation.obsDt.slice(0, 10)
      counts.set(date, (counts.get(date) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort(([first], [second]) => first.localeCompare(second))
      .slice(-7)
  }, [recentInWindow])
  const maxDailyRecords = Math.max(...dailyRecords.map(([, count]) => count), 1)

  const tabs: Array<{ id: ExplorerTab; label: string; count: number | null }> = [
    { id: "recent", label: "Recent records", count: recentInWindow.length },
    { id: "notable", label: "Notable", count: notable?.length ?? null },
    { id: "species", label: "Species list", count: species?.length ?? null },
  ]

  return (
    <section aria-labelledby="ebird-heading" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionLabel>eBird · RV University hotspot</SectionLabel>
          <h2
            id="ebird-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl"
          >
            Birds seen on campus
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Explore recent reports, notable sightings, and the complete eBird
            hotspot checklist history—all from one searchable field guide.
          </p>
        </div>
        <a
          href={EBIRD_HOTSPOT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:bg-muted"
        >
          Open hotspot on eBird <ArrowUpRight className="size-4" aria-hidden />
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={Bird}
          label="All-time species"
          value={hotspotLoading && !species ? "—" : speciesCount.toLocaleString("en-IN")}
          hint="Species in the hotspot checklist archive"
        />
        <MetricCard
          icon={CalendarDays}
          label={`${recentWindow}-day records`}
          value={recentLoading ? "—" : recentInWindow.length.toLocaleString("en-IN")}
          hint="Recent species records returned by eBird"
        />
        <MetricCard
          icon={Users}
          label="Recent checklists"
          value={recentLoading ? "—" : checklistCount.toLocaleString("en-IN")}
          hint="Distinct recent checklist IDs"
        />
        <MetricCard
          icon={MapPin}
          label="Latest report"
          value={latestReportDate
            ? formatObservationDate(latestReportDate)
            : hotspotLoading
              ? "Loading"
              : "No recent reports"}
          hint={hotspot?.name || "RV University hotspot"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]">
        <section className="min-w-0 rounded-3xl border border-border bg-card/90 p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-foreground">Hotspot activity</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {hotspot?.name || "RV University, Bengaluru"}
                {hotspot?.subnational1Code ? ` · ${hotspot.subnational1Code}` : ""}
              </p>
            </div>
            {hotspot?.numSpeciesAllTime ? (
              <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {hotspot.numSpeciesAllTime.toLocaleString("en-IN")} species recorded
              </span>
            ) : null}
          </div>
          <div className="mt-4">
            {hotspotLoading ? (
              <LoadingState label="eBird hotspot location" />
            ) : hotspotError ? (
              <ErrorState title="Hotspot details unavailable" message={hotspotError} />
            ) : hotspot ? (
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
                <BiodiversityMap
                  latitude={hotspot.latitude}
                  longitude={hotspot.longitude}
                  label={hotspot.name}
                />
                <div className="flex flex-col justify-between rounded-2xl border border-border bg-background/70 p-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Latest activity
                    </p>
                    <p className="mt-2 text-lg font-semibold text-foreground">
                      {latestReportDate
                        ? formatObservationDate(latestReportDate)
                        : "No date available"}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {recentSpeciesCount.toLocaleString("en-IN")} distinct species
                      in the selected {recentWindow}-day window.
                    </p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${hotspot.latitude},${hotspot.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open hotspot coordinates <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </div>
              </div>
            ) : (
              <EmptyState message="Hotspot coordinates have not been published." />
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card/90 p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-foreground">Reports by day</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Returned recent records · last {recentWindow} days
              </p>
            </div>
            <CalendarDays className="size-5 text-primary" aria-hidden />
          </div>
          {recentLoading ? (
            <div className="mt-4"><LoadingState label="recent eBird records" /></div>
          ) : recentError ? (
            <div className="mt-4"><ErrorState title="Recent activity unavailable" message={recentError} /></div>
          ) : dailyRecords.length ? (
            <div
              className="mt-6 grid h-40 grid-cols-7 items-end gap-2"
              role="img"
              aria-label="Recent eBird records grouped by reported observation date"
            >
              {dailyRecords.map(([date, count]) => (
                <div key={date} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-medium text-foreground">{count}</span>
                  <div className="flex h-full w-full items-end">
                    <div
                      className="w-full rounded-t-md bg-primary/75"
                      style={{ height: `${Math.max(6, (count / maxDailyRecords) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" })
                      .format(new Date(`${date}T00:00:00`))}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState message="No records were returned for this date range." />
            </div>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Counts describe eBird’s recent-record feed, not a census of every bird on campus.
          </p>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border bg-card/90 shadow-sm">
        <div className="border-b border-border p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h3 className="font-semibold text-foreground">Explore the hotspot records</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Search, filter by bird family, and switch between recent reports and the full species inventory.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="eBird data views">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  id={`ebird-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`ebird-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition aria-selected:border-primary aria-selected:bg-primary aria-selected:text-primary-foreground hover:bg-muted aria-selected:hover:bg-primary"
                >
                  {tab.label}
                  {tab.count !== null ? (
                    <span className="rounded-full bg-background/20 px-2 py-0.5 text-[10px]">
                      {tab.count.toLocaleString("en-IN")}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-[minmax(15rem,1fr)_minmax(11rem,0.5fr)_auto]">
            <label className="relative block">
              <span className="sr-only">Search eBird birds and families</span>
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search common name, scientific name, family"
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label>
              <span className="sr-only">Filter by family</span>
              <select
                value={familyFilter}
                onChange={(event) => setFamilyFilter(event.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All families</option>
                {familyOptions.map((family) => (
                  <option key={family} value={family}>{family}</option>
                ))}
              </select>
            </label>
            {activeTab === "recent" ? (
              <div className="flex items-center gap-2">
                {[7, 30].map((days) => (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={recentWindow === days}
                    onClick={() => setRecentWindow(days as RecentWindow)}
                    className="h-10 rounded-lg border border-border px-3 text-xs font-medium text-foreground transition hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                  >
                    {days} days
                  </button>
                ))}
                <label className="sr-only" htmlFor="ebird-sort">Sort recent records</label>
                <select
                  id="ebird-sort"
                  value={recentSort}
                  onChange={(event) => setRecentSort(event.target.value as RecentSort)}
                  className="h-10 min-w-32 rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="date">Newest first</option>
                  <option value="species">Species A–Z</option>
                  <option value="count">Largest count</option>
                </select>
              </div>
            ) : null}
          </div>
        </div>

        {activeTab === "recent" ? (
          <div id="ebird-panel-recent" role="tabpanel" aria-labelledby="ebird-tab-recent" className="p-4 sm:p-5">
            {recentLoading ? (
              <LoadingState label="recent eBird sightings" />
            ) : recentError ? (
              <ErrorState title="Recent sightings unavailable" message={recentError} />
            ) : filteredRecent.length ? (
              <>
                <p className="mb-4 text-xs text-muted-foreground" aria-live="polite">
                  Showing {filteredRecent.length.toLocaleString("en-IN")} of{" "}
                  {recentInWindow.length.toLocaleString("en-IN")} records from the last {recentWindow} days.
                </p>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredRecent.map((observation) => (
                    <ObservationRecordCard
                      key={`${observation.subId}-${observation.speciesCode}-${observation.obsDt}`}
                      observation={observation}
                      taxon={speciesByCode.get(observation.speciesCode)}
                      familyName={speciesByCode.get(observation.speciesCode)?.familyComName}
                    />
                  ))}
                </div>
              </>
            ) : (
              <EmptyState message="No recent records match these filters. Try another family, search, or date range." />
            )}
          </div>
        ) : null}

        {activeTab === "notable" ? (
          <div id="ebird-panel-notable" role="tabpanel" aria-labelledby="ebird-tab-notable" className="p-4 sm:p-5">
            {notableLoading ? (
              <LoadingState label="notable eBird sightings" />
            ) : notableError ? (
              <ErrorState title="Notable sightings unavailable" message={notableError} />
            ) : filteredNotable.length ? (
              <>
                <div className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    eBird marks these as notable reports for the region. They are
                    community observations, not formal rarity confirmations.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredNotable.map((observation) => (
                    <ObservationRecordCard
                      key={`${observation.subId}-${observation.speciesCode}-${observation.obsDt}`}
                      observation={observation}
                      taxon={speciesByCode.get(observation.speciesCode)}
                      familyName={speciesByCode.get(observation.speciesCode)?.familyComName}
                      notable
                    />
                  ))}
                </div>
              </>
            ) : (
              <EmptyState message="No notable sightings were returned for this hotspot in the last 30 days." />
            )}
          </div>
        ) : null}

        {activeTab === "species" ? (
          <div id="ebird-panel-species" role="tabpanel" aria-labelledby="ebird-tab-species" className="p-4 sm:p-5">
            {speciesLoading ? (
              <LoadingState label="all-time eBird species inventory" />
            ) : speciesError ? (
              <ErrorState title="Species inventory unavailable" message={speciesError} />
            ) : filteredSpecies.length ? (
              <>
                <p className="mb-4 text-xs text-muted-foreground" aria-live="polite">
                  {filteredSpecies.length.toLocaleString("en-IN")} of{" "}
                  {(species ?? []).length.toLocaleString("en-IN")} species
                  {hotspot?.numSpeciesAllTime
                    ? ` · hotspot reports ${hotspot.numSpeciesAllTime.toLocaleString("en-IN")} all-time`
                    : ""}
                </p>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredSpecies.map((item) => (
                    <li
                      key={item.speciesCode}
                      className="group overflow-hidden rounded-2xl border border-border bg-background/60 shadow-sm transition hover:-translate-y-0.5 hover:bg-card hover:shadow-md"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-secondary/80 via-background to-primary/5">
                        <BirdIllustration
                          taxon={item}
                          commonName={item.comName}
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        />
                        <span className="absolute left-3 top-3 rounded-full border border-border/70 bg-background/90 px-2.5 py-1 text-[10px] font-medium text-foreground backdrop-blur">
                          {item.familyComName || "Campus bird"}
                        </span>
                        <a
                          href={`https://ebird.org/species/${encodeURIComponent(item.speciesCode)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${item.comName} on eBird`}
                          className="absolute right-3 top-3 rounded-full border border-border/70 bg-background/90 p-2 text-primary backdrop-blur transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ExternalLink className="size-4" aria-hidden />
                        </a>
                        <span className="absolute bottom-3 right-3 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-medium text-foreground backdrop-blur">
                          AI illustration
                        </span>
                      </div>
                      <div className="p-4">
                        <h4 className="truncate text-base font-semibold text-foreground">
                          {item.comName}
                        </h4>
                        <p className="mt-1 truncate text-xs italic text-muted-foreground">
                          {item.sciName}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch(item.comName)
                            setActiveTab("recent")
                          }}
                          className="mt-4 inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium text-primary transition hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`Show recent reports for ${item.comName}`}
                        >
                          Explore reports
                          <ArrowUpRight className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <EmptyState message="No species match the current search and family filters." />
            )}
          </div>
        ) : null}
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-secondary/40 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">Bird artwork is illustration, not evidence</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            The full, stable species list and changing recent sightings share
            the same scientific-name-matched sticker illustrations. Artwork is
            AI-generated and is not observation evidence.
          </p>
        </div>
        <a
          href={BIRD_STICKER_REPOSITORY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Bird stickers by Huashu · CC BY 4.0 <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Data provided by eBird, Cornell Lab of Ornithology. Recent reports are
        not a complete census and can be revised by observers.
      </p>
    </section>
  )
}
