import {
  biodiversityUpstreamErrorResponse,
  getINaturalistObservation,
} from "@/lib/biodiversity-api"

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const observationId = Number(id)

  if (!Number.isSafeInteger(observationId) || observationId < 1) {
    return Response.json({ error: "Invalid observation ID." }, { status: 400 })
  }

  try {
    const observation = await getINaturalistObservation(observationId)

    if (!observation) {
      return Response.json(
        { error: "This observation was not found in the RV University project." },
        { status: 404 }
      )
    }

    return Response.json(observation)
  } catch (error) {
    return biodiversityUpstreamErrorResponse("iNaturalist observation details", error)
  }
}
