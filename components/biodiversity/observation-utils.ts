import type { INatObservation } from "@/lib/types"

export function getObservationCommonName(observation: INatObservation) {
  return (
    observation.taxon?.preferred_common_name ??
    observation.species_guess ??
    observation.taxon?.name ??
    "Unidentified observation"
  )
}

export function getObservationScientificName(observation: INatObservation) {
  return observation.taxon?.name ?? "Scientific name not available"
}

export function getMediumPhotoUrl(url?: string | null) {
  if (!url) return null
  return url.replace("/square.", "/medium.")
}

export function getLargePhotoUrl(url?: string | null) {
  if (!url) return null
  return url.replace("/square.", "/large.")
}

export function formatObservationDate(dateValue?: string | null) {
  if (!dateValue) return "Date unavailable"
  const parsedDate = new Date(`${dateValue.slice(0, 10)}T00:00:00`)

  if (Number.isNaN(parsedDate.getTime())) return dateValue

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsedDate)
}

export function formatMonth(dateValue: string) {
  const parsedDate = new Date(`${dateValue.slice(0, 7)}-01T00:00:00`)
  return Number.isNaN(parsedDate.getTime())
    ? dateValue
    : new Intl.DateTimeFormat("en-IN", { month: "short" }).format(parsedDate)
}
