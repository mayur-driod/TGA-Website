import {
  biodiversityUpstreamErrorResponse,
  getEBirdHotspotSpecies,
  getEBirdHotspotId,
} from "@/lib/biodiversity-api"

export async function GET() {
  const apiKey = process.env.EBIRD_API_KEY?.trim()
  if (!apiKey) {
    return Response.json(
      { error: "Live eBird data needs an EBIRD_API_KEY configured on the server." },
      { status: 503 }
    )
  }

  try {
    return Response.json(
      await getEBirdHotspotSpecies(getEBirdHotspotId(), apiKey)
    )
  } catch (error) {
    return biodiversityUpstreamErrorResponse("eBird hotspot species", error)
  }
}
