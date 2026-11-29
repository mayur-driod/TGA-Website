import {
  biodiversityUpstreamErrorResponse,
  fetchINaturalist,
} from "@/lib/biodiversity-api"
import type { INatObservation } from "@/lib/types"

type INaturalistResponse = {
  total_results: number
  results: INatObservation[]
}

const QUALITY_GRADES = new Set(["research", "needs_id", "casual"])
const ICONIC_TAXA = new Set([
  "Aves",
  "Amphibia",
  "Reptilia",
  "Mammalia",
  "Insecta",
  "Mollusca",
  "Plantae",
  "Fungi",
])

function boundedInteger(value: string | null, fallback: number, max: number) {
  if (!value) return fallback
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0
    ? Math.min(parsed, max)
    : fallback
}

export async function GET(request: Request) {
  const incomingParams = new URL(request.url).searchParams
  const page = boundedInteger(incomingParams.get("page"), 1, 1_000)
  const perPage = boundedInteger(incomingParams.get("per_page"), 24, 48)
  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
    order_by: "observed_on",
    order: "desc",
  })

  const query = incomingParams.get("q")?.trim().slice(0, 100)
  const observer = incomingParams.get("observer")?.trim().slice(0, 100)
  const year = incomingParams.get("year")
  const qualityGrade = incomingParams.get("quality_grade")
  const iconicTaxon = incomingParams.get("iconic_taxon")

  if (query) params.set("q", query)
  if (observer) params.set("user_id", observer)
  if (year && /^\d{4}$/.test(year)) params.set("year", year)
  if (qualityGrade && QUALITY_GRADES.has(qualityGrade)) {
    params.set("quality_grade", qualityGrade)
  }
  if (iconicTaxon && ICONIC_TAXA.has(iconicTaxon)) {
    params.append("iconic_taxa[]", iconicTaxon)
  }

  try {
    const payload = await fetchINaturalist<INaturalistResponse>(
      "observations",
      params,
      3_600
    )

    return Response.json({
      totalResults: payload.total_results,
      observations: payload.results,
      page,
      perPage,
    })
  } catch (error) {
    return biodiversityUpstreamErrorResponse("iNaturalist observations", error)
  }
}
