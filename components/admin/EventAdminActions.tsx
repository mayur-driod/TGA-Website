"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import type { Role } from "@prisma/client"

import { Button } from "@/components/ui/button"
import { Permissions } from "@/lib/permissions"

export function EventAdminActions({
  eventId,
  eventSlug,
  eventTitle,
  role,
  status,
}: {
  eventId: string
  eventSlug: string
  eventTitle: string
  role: Role
  status: string
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const duplicate = async () => {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/admin/events/${eventId}/duplicate`, { method: "POST" })
      const data = await response.json() as { error?: string; event?: { id: string } }
      if (!response.ok || !data.event) {
        setError(data.error ?? "Unable to duplicate the event.")
        return
      }
      router.push(`/admin/events/${data.event.id}/edit`)
    } catch (requestError) {
      console.error("Event duplication failed.", requestError)
      setError("Unable to duplicate the event. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  const removeOrCancel = async () => {
    if (!window.confirm(`Delete or cancel "${eventTitle}"? Events with registrations will be cancelled and retained.`)) {
      return
    }
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/admin/events/${eventId}`, { method: "DELETE" })
      const data = await response.json() as { error?: string }
      if (!response.ok) {
        setError(data.error ?? "Unable to delete or cancel the event.")
        return
      }
      router.push("/admin/events")
      router.refresh()
    } catch (requestError) {
      console.error("Event delete request failed.", requestError)
      setError("Unable to delete or cancel the event. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild size="sm" variant="outline"><Link href={`/admin/events/${eventId}/edit`}>Edit</Link></Button>
      <Button type="button" size="sm" variant="outline" onClick={() => void duplicate()} disabled={busy}>Duplicate</Button>
      {status === "PUBLISHED" || status === "CANCELLED" ? <Button asChild size="sm" variant="outline"><Link href={`/events/${eventSlug}`} target="_blank" rel="noopener noreferrer">Public page</Link></Button> : null}
      {Permissions.canDeleteEvents(role) ? <Button type="button" size="sm" variant="destructive" onClick={() => void removeOrCancel()} disabled={busy}>Delete / cancel</Button> : null}
      {error ? <p className="w-full text-xs text-destructive" role="alert">{error}</p> : null}
    </div>
  )
}
