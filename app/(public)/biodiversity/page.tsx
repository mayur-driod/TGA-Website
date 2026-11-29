import BiodiversityExplorer from "@/components/biodiversity/BiodiversityExplorer"

type SearchParams = {
  q?: string | string[]
  observer?: string | string[]
  year?: string | string[]
  iconic_taxon?: string | string[]
  quality_grade?: string | string[]
  page?: string | string[]
}

type PageProps = {
  searchParams: Promise<SearchParams>
}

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

const QUALITY_GRADES = new Set(["research", "needs_id", "casual"])

function getSingleValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : ""
}

function boundedPage(value: string) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1_000) : 1
}

export default async function BiodiversityPage({ searchParams }: PageProps) {
  const params = await searchParams
  const year = getSingleValue(params.year)
  const numericYear = Number(year)
  const validYear =
    /^\d{4}$/.test(year) &&
    numericYear >= 1900 &&
    numericYear <= new Date().getFullYear()
  const requestedTaxon = getSingleValue(params.iconic_taxon)
  const requestedQualityGrade = getSingleValue(params.quality_grade)
  const initialFilters = {
    q: getSingleValue(params.q).slice(0, 100),
    observer: getSingleValue(params.observer).slice(0, 100),
    year: validYear ? year : "",
    iconic_taxon: ICONIC_TAXA.has(requestedTaxon) ? requestedTaxon : "",
    quality_grade: QUALITY_GRADES.has(requestedQualityGrade)
      ? requestedQualityGrade
      : "",
    page: boundedPage(getSingleValue(params.page)),
  }

  return (
    <BiodiversityExplorer
      key={JSON.stringify(initialFilters)}
      initialFilters={initialFilters}
    />
  )
}
