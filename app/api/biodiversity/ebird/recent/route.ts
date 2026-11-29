import {
  biodiversityUpstreamErrorResponse,
  fetchEBird,
  getEBirdHotspotId,
  normalizeEBirdObservations,
} from "@/lib/biodiversity-api"
import type { EBirdObservation } from "@/lib/types"

export async function GET() {
  const apiKey = process.env.EBIRD_API_KEY?.trim()
  if (!apiKey) {
    return Response.json(
      { error: "Live eBird data needs an EBIRD_API_KEY configured on the server." },
      { status: 503 }
    )
  }

  const hotspotId = getEBirdHotspotId()
  const params = new URLSearchParams({
    back: "30",
    detail: "full",
    maxResults: "1000",
  })

  try {
    const observations = await fetchEBird<EBirdObservation[]>(
      `data/obs/${encodeURIComponent(hotspotId)}/recent`,
      params,
      3_600,
      apiKey
    )

    return Response.json(normalizeEBirdObservations(observations))
  } catch (error) {
    return biodiversityUpstreamErrorResponse("recent eBird sightings", error)
  }
}
