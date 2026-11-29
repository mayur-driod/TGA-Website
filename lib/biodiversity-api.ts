import "server-only"

import type {
  INatObservation,
  INatStats,
  INatTaxon,
  INatTaxonAncestor,
  EBirdObservation,
  EBirdSpecies,
} from "@/lib/types"

const INATURALIST_API_URL = "https://api.inaturalist.org/v1/"
const EBIRD_API_URL = "https://api.ebird.org/v2/"
const REQUEST_TIMEOUT_MS = 8_000
const DEFAULT_PROJECT_SLUG = "wildlife-of-rv-university"
const DEFAULT_HOTSPOT_ID = "L22401771"

type INaturalistResponse<T> = {
  total_results: number
  results: T[]
}

type INatObservationListResponse = INaturalistResponse<INatObservation>

type INatSpeciesCount = {
  count: number
  taxon: Pick<INatTaxon, "id" | "name" | "iconic_taxon_name">
}

type INatObserverResponse = {
  user_id: number
  observation_count: number
  species_count: number
  user: INatObservation["user"]
}

type INatHistogramResponse = {
  results: {
    month?: Record<string, number>
  }
}

type INatTaxonResponse = INaturalistResponse<
  INatTaxon & {
    ancestors?: INatTaxonAncestor[]
  }
>

type EBirdObservationPayload = Omit<
  EBirdObservation,
  "subId" | "userDisplayName"
> & {
  subId?: string
  subID?: string
  userDisplayName?: string
}

export class BiodiversityUpstreamError extends Error {
  constructor(
    readonly source: string,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options)
    this.name = "BiodiversityUpstreamError"
  }
}

export function getINaturalistProjectSlug() {
  return process.env.INATURALIST_PROJECT_SLUG?.trim() || DEFAULT_PROJECT_SLUG
}

export function getEBirdHotspotId() {
  return process.env.EBIRD_HOTSPOT_ID?.trim() || DEFAULT_HOTSPOT_ID
}

async function requestJson<T>(
  url: URL,
  source: string,
  revalidate: number,
  headers?: HeadersInit
): Promise<T> {
  let response: Response

  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate },
    })
  } catch (error) {
    throw new BiodiversityUpstreamError(
      source,
      `${source} request failed or exceeded ${REQUEST_TIMEOUT_MS / 1000} seconds.`,
      { cause: error }
    )
  }

  if (!response.ok) {
    throw new BiodiversityUpstreamError(
      source,
      `${source} returned HTTP ${response.status}.`
    )
  }

  try {
    return (await response.json()) as T
  } catch (error) {
    throw new BiodiversityUpstreamError(
      source,
      `${source} returned an invalid response.`,
      { cause: error }
    )
  }
}

export async function fetchINaturalist<T>(
  resource: string,
  params: URLSearchParams,
  revalidate: number,
  includeProject = true
) {
  const url = new URL(resource, INATURALIST_API_URL)
  params.forEach((value, key) => url.searchParams.append(key, value))
  if (includeProject) {
    url.searchParams.set("project_id", getINaturalistProjectSlug())
  }

  return requestJson<T>(url, "iNaturalist", revalidate)
}

export async function fetchEBird<T>(
  resource: string,
  params: URLSearchParams,
  revalidate: number,
  apiKey: string
) {
  const url = new URL(resource, EBIRD_API_URL)
  params.forEach((value, key) => url.searchParams.append(key, value))

  return requestJson<T>(url, "eBird", revalidate, {
    "X-eBirdApiToken": apiKey,
    Accept: "application/json",
  })
}

export function normalizeEBirdObservations(
  observations: EBirdObservationPayload[]
): EBirdObservation[] {
  return observations.map((observation) => ({
    ...observation,
    subId: observation.subId ?? observation.subID ?? "",
    userDisplayName: observation.userDisplayName ?? "eBird observer",
  }))
}

export async function getEBirdHotspotSpecies(
  hotspotId: string,
  apiKey: string
): Promise<EBirdSpecies[]> {
  const speciesCodes = await fetchEBird<string[]>(
    `product/spplist/${encodeURIComponent(hotspotId)}`,
    new URLSearchParams(),
    86_400,
    apiKey
  )

  if (!Array.isArray(speciesCodes)) {
    throw new BiodiversityUpstreamError(
      "eBird",
      "eBird returned an invalid hotspot species list."
    )
  }

  if (speciesCodes.length === 0) return []

  const taxonomy = await fetchEBird<EBirdSpecies[]>(
    "ref/taxonomy/ebird",
    new URLSearchParams({
      fmt: "json",
      locale: "en",
      species: speciesCodes.join(","),
    }),
    86_400,
    apiKey
  )

  return taxonomy.sort((first, second) =>
    first.comName.localeCompare(second.comName)
  )
}

export async function getINaturalistObservation(id: number) {
  const observationResponse = await fetchINaturalist<INatObservationListResponse>(
    `observations/${id}`,
    new URLSearchParams(),
    86_400
  )
  const observation = observationResponse.results[0]

  if (!observation?.taxon?.id) {
    return observation ?? null
  }

  const taxonResponse = await fetchINaturalist<INatTaxonResponse>(
    `taxa/${observation.taxon.id}`,
    new URLSearchParams(),
    86_400,
    false
  )
  const taxon = taxonResponse.results[0]

  if (!taxon) {
    throw new BiodiversityUpstreamError(
      "iNaturalist",
      "iNaturalist did not return taxonomic details for this observation."
    )
  }

  const conservationStatus =
    observation.taxon.conservation_status ??
    taxon.conservation_statuses?.find((status) =>
      status.authority?.toLowerCase().includes("iucn")
    ) ??
    taxon.conservation_statuses?.[0] ??
    null

  return {
    ...observation,
    taxon: {
      ...observation.taxon,
      ancestors: taxon.ancestors,
      conservation_status: conservationStatus,
    },
  } satisfies INatObservation
}

export async function getINaturalistStats(): Promise<INatStats> {
  const speciesParams = new URLSearchParams({
    per_page: "500",
    order_by: "count",
    order: "desc",
  })
  const observersParams = new URLSearchParams({
    per_page: "6",
    order_by: "observations_count",
    order: "desc",
  })
  const histogramParams = new URLSearchParams({
    interval: "month",
    date_field: "observed",
  })
  const summaryParams = new URLSearchParams({ per_page: "0" })

  const [summary, speciesCounts, observers, histogram] = await Promise.all([
    fetchINaturalist<INaturalistResponse<unknown>>(
      "observations",
      summaryParams,
      86_400
    ),
    fetchINaturalist<INaturalistResponse<INatSpeciesCount>>(
      "observations/species_counts",
      speciesParams,
      86_400
    ),
    fetchINaturalist<INaturalistResponse<INatObserverResponse>>(
      "observations/observers",
      observersParams,
      86_400
    ),
    fetchINaturalist<INatHistogramResponse>(
      "observations/histogram",
      histogramParams,
      86_400
    ),
  ])

  const groupCounts = new Map<string, number>()
  for (const result of speciesCounts.results) {
    const name = result.taxon.iconic_taxon_name
    if (name) {
      groupCounts.set(name, (groupCounts.get(name) ?? 0) + result.count)
    }
  }

  const monthlyObservations = Object.entries(histogram.results.month ?? {})
    .sort(([firstDate], [secondDate]) => firstDate.localeCompare(secondDate))
    .slice(-12)
    .map(([date, count]) => ({ date, count }))

  return {
    totalObservations: summary.total_results,
    totalSpecies: speciesCounts.total_results,
    totalObservers: observers.total_results,
    groupCounts: [...groupCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((first, second) => second.count - first.count)
      .slice(0, 6),
    topObservers: observers.results.flatMap((result) =>
      result.user
        ? [
            {
              user: result.user,
              observation_count: result.observation_count,
              species_count: result.species_count,
            },
          ]
        : []
    ),
    monthlyObservations,
  }
}

export function biodiversityUpstreamErrorResponse(
  source: string,
  error: unknown
) {
  console.error(`[biodiversity] ${source} request failed`, error)

  return Response.json(
    { error: `Could not load ${source}. Try refreshing.` },
    { status: 503 }
  )
}
