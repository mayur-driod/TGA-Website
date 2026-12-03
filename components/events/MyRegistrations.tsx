"use client"

import Link from "next/link"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { formatEventDate } from "@/lib/events/format"

type Registration = {
  id: string
  status: string
  event: {
    slug: string
    title: string
    startAt: Date
    endAt: Date | null
  }
}

export function MyRegistrations({ registrations }: { registrations: Registration[] }) {
  const [items, setItems] = useState(registrations)
  const [error, setError] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  const cancel = async (id: string) => {
    setError(null)
    setCancellingId(id)
    try {
      const response = await fetch(`/api/me/registrations/${id}`, { method: "DELETE" })
      const result = await response.json() as { error?: string }
      if (!response.ok) {
        setError(result.error ?? "Unable to cancel this registration.")
        return
      }
      setItems((previous) => previous.map((item) => item.id === id ? { ...item, status: "CANCELLED" } : item))
    } catch (requestError) {
      console.error("Registration cancellation request failed.", requestError)
      setError("We could not reach the registration service. Please try again.")
    } finally {
      setCancellingId(null)
    }
  }

  if (items.length === 0) {
    return <p className="mt-3 text-sm text-muted-foreground">No registrations yet. Explore upcoming events and register from an event page.</p>
  }

  return (
    <div className="mt-4 space-y-3">
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      {items.map((item) => (
        <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
          <div>
            <Link href={`/events/${item.event.slug}`} className="font-medium text-foreground hover:underline">{item.event.title}</Link>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatEventDate(item.event.startAt, item.event.endAt)} · {item.status.replace("_", " ")}
            </p>
          </div>
          {item.status === "CONFIRMED" || item.status === "WAITLISTED" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={cancellingId === item.id}
              onClick={() => void cancel(item.id)}
            >
              {cancellingId === item.id ? "Cancelling..." : "Cancel registration"}
            </Button>
          ) : null}
        </article>
      ))}
    </div>
  )
}
