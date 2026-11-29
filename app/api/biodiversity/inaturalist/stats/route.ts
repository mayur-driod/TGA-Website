import {
  biodiversityUpstreamErrorResponse,
  getINaturalistStats,
} from "@/lib/biodiversity-api"

export async function GET() {
  try {
    return Response.json(await getINaturalistStats())
  } catch (error) {
    return biodiversityUpstreamErrorResponse("iNaturalist statistics", error)
  }
}
