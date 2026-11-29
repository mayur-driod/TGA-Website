import { notFound } from "next/navigation"

import ObservationDetail from "@/components/biodiversity/ObservationDetail"

type PageProps = {
  params: Promise<{ id: string }>
}

export default async function ObservationPage({ params }: PageProps) {
  const { id } = await params

  if (!/^[1-9]\d*$/.test(id)) {
    notFound()
  }

  const observationId = Number(id)
  if (!Number.isSafeInteger(observationId)) {
    notFound()
  }

  return <ObservationDetail key={id} observationId={observationId} />
}
