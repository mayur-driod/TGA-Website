"use client"

import Link from "next/link"
import { useState } from "react"

import { Button } from "@/components/ui/button"

export function CancelRegistrationForm({ token }: { token: string }) {
  const [complete, setComplete] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/events/registrations/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) {
        setError(result.error ?? "Unable to cancel this registration.")
        return
      }
      setComplete(true)
    } catch (requestError) {
      console.error("Email cancellation request failed.", requestError)
      setError("We could not reach the registration service. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (complete) {
    return (
      <div className="space-y-3" role="status" aria-live="polite">
        <p>Your registration has been cancelled. If someone was waitlisted, they have been notified.</p>
        <Button asChild variant="outline"><Link href="/events">Browse events</Link></Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p>This will cancel the registration linked to this email. You can’t undo this action.</p>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="button" variant="destructive" onClick={() => void submit()} disabled={loading}>
        {loading ? "Cancelling..." : "Confirm cancellation"}
      </Button>
    </div>
  )
}
