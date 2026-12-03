"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"

type Counts = { registered: number; checkedIn: number; waitlisted: number; remaining: number | null }
type Attendee = { id: string; name: string; email: string; status: string; checkedInAt: string | null }
type CheckInResult = {
  state: string
  message?: string
  registration?: Attendee
  registrations?: Attendee[]
}

export function EventCheckIn({ eventId }: { eventId: string }) {
  const [counts, setCounts] = useState<Counts | null>(null)
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const refreshCounts = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/events/${eventId}/check-in`)
      const data = await response.json() as { counts?: Counts; error?: string }
      if (!response.ok || !data.counts) {
        setError(data.error ?? "Unable to load event counts.")
        return
      }
      setCounts(data.counts)
    } catch (requestError) {
      console.error("Event check-in counts request failed.", requestError)
      setError("Unable to load check-in counts.")
    }
  }, [eventId])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    fetch(`/api/admin/events/${eventId}/check-in`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json() as { counts?: Counts; error?: string }
        if (!response.ok || !data.counts) {
          throw new Error(data.error ?? "Unable to load event counts.")
        }
        if (active) setCounts(data.counts)
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return
        console.error("Event check-in counts request failed.", requestError)
        if (active) setError("Unable to load check-in counts.")
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [eventId])

  const submit = useCallback(async (payload: { search: string } | { registrationId: string }) => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const response = await fetch(`/api/admin/events/${eventId}/check-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await response.json() as CheckInResult
      setResult(data)
      if (data.state === "checked-in") {
        setQuery("")
        await refreshCounts()
      }
      if (!response.ok && !["already-checked-in", "cancelled", "not-found", "not-confirmed"].includes(data.state)) {
        setError(data.message ?? "Unable to check in this attendee.")
      }
    } catch (requestError) {
      console.error("Event check-in request failed.", requestError)
      setError("We could not reach the check-in service. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [eventId, refreshCounts])

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (query.trim()) void submit({ search: query.trim() })
  }

  const renderResult = () => {
    if (!result) return null
    if (result.state === "choose-attendee" && result.registrations) {
      return (
        <div className="space-y-2" role="status" aria-live="polite">
          <p className="font-medium text-foreground">Several attendees matched. Choose the correct person:</p>
          {result.registrations.map((attendee) => (
            <Button key={attendee.id} type="button" variant="outline" className="w-full justify-between" disabled={loading || attendee.status === "CHECKED_IN"} onClick={() => void submit({ registrationId: attendee.id })}>
              <span>{attendee.name} · {attendee.email}</span><span>{attendee.status === "CHECKED_IN" ? "Already checked in" : "Check in"}</span>
            </Button>
          ))}
        </div>
      )
    }
    const text = result.state === "checked-in"
      ? `${result.registration?.name ?? "Attendee"} checked in successfully.`
      : result.state === "already-checked-in"
        ? `${result.registration?.name ?? "Attendee"} already checked in${result.registration?.checkedInAt ? ` at ${new Date(result.registration.checkedInAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })}` : ""}.`
        : result.message ?? "Unable to check in this registration."
    const positive = result.state === "checked-in" || result.state === "already-checked-in"
    return <p className={`rounded-md border px-3 py-2 text-sm ${positive ? "border-primary/30 bg-secondary text-foreground" : "border-destructive/30 bg-destructive/5 text-destructive"}`} role="status" aria-live="polite">{text}</p>
  }

  return (
    <div className="space-y-6">
      {counts ? (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-card p-3"><dt className="text-xs text-muted-foreground">Registered</dt><dd className="mt-1 text-xl font-semibold">{counts.registered}</dd></div>
          <div className="rounded-lg border border-border bg-card p-3"><dt className="text-xs text-muted-foreground">Checked in</dt><dd className="mt-1 text-xl font-semibold">{counts.checkedIn}</dd></div>
          <div className="rounded-lg border border-border bg-card p-3"><dt className="text-xs text-muted-foreground">Remaining</dt><dd className="mt-1 text-xl font-semibold">{counts.remaining ?? "—"}</dd></div>
          <div className="rounded-lg border border-border bg-card p-3"><dt className="text-xs text-muted-foreground">Waitlisted</dt><dd className="mt-1 text-xl font-semibold">{counts.waitlisted}</dd></div>
        </dl>
      ) : <p className="text-sm text-muted-foreground" role="status">Loading event counts...</p>}

      <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="text-lg font-semibold">Find an attendee</h2>
        <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="attendee-search" className="sr-only">Search attendee name or email</label>
          <input id="attendee-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or email address" className="h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" />
          <Button type="submit" disabled={!query.trim() || loading}>{loading ? "Checking..." : "Search"}</Button>
        </form>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        {renderResult()}
      </section>
    </div>
  )
}
