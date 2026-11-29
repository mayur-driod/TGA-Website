import {
  BiodiversityUpstreamError,
  biodiversityUpstreamErrorResponse,
  fetchEBird,
  getEBirdHotspotId,
} from "@/lib/biodiversity-api"
import type { EBirdHotspot } from "@/lib/types"

export async function GET() {
  const apiKey = process.env.EBIRD_API_KEY?.trim()
  if (!apiKey) {
    return Response.json(
      { error: "Live eBird data needs an EBIRD_API_KEY configured on the server." },
      { status: 503 }
    )
  }

  try {
    const response = await fetchEBird<EBirdHotspot | EBirdHotspot[]>(
      `ref/hotspot/info/${encodeURIComponent(getEBirdHotspotId())}`,
      new URLSearchParams(),
      3_600,
      apiKey
    )
    const hotspot = Array.isArray(response) ? response[0] : response

    if (!hotspot) {
      throw new BiodiversityUpstreamError(
        "eBird",
        "eBird did not return this hotspot."
      )
    }

    return Response.json(hotspot)
  } catch (error) {
    return biodiversityUpstreamErrorResponse("eBird hotspot details", error)
  }
}
