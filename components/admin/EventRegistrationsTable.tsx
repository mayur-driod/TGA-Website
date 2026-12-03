"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import type { EventQuestion } from "@/lib/events/validation"

type Registration = {
  id: string
  name: string
  email: string
  phone: string | null
  organization: string | null
  answers: unknown
  status: string
  checkedInAt: string | null
  createdAt: string
}

type ListResult = {
  registrations: Registration[]
  pagination: { page: number; pages: number; total: number }
  counts: { registered: number; checkedIn: number; remaining: number | null; waitlisted: number }
}

export function EventRegistrationsTable({
  eventId,
  questions,
}: {
  eventId: string
  questions: EventQuestion[]
}) {
  const [result, setResult] = useState<ListResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("ALL")
  const [sort, setSort] = useState("createdAt")
  const [page, setPage] = useState(1)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualAnswers, setManualAnswers] = useState<Record<string, string | boolean>>({})
  const [manualError, setManualError] = useState<string | null>(null)
  const exportParams = new URLSearchParams()
  if (query) exportParams.set("search", query)
  if (status !== "ALL") exportParams.set("status", status)
  const exportQuery = exportParams.toString()

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ page: String(page), pageSize: "25", sort })
    if (query) params.set("search", query)
    if (status !== "ALL") params.set("status", status)
    try {
      const response = await fetch(`/api/admin/events/${eventId}/registrations?${params}`)
      const data = await response.json() as ListResult & { error?: string }
      if (!response.ok) {
        setError(data.error ?? "Unable to load registrations.")
        return
      }
      setResult(data)
    } catch (requestError) {
      console.error("Event registration list request failed.", requestError)
      setError("We could not load registrations. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [eventId, page, query, sort, status])

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ page: String(page), pageSize: "25", sort })
    if (query) params.set("search", query)
    if (status !== "ALL") params.set("status", status)

    fetch(`/api/admin/events/${eventId}/registrations?${params}`)
      .then(async (response) => {
        const data = await response.json() as ListResult & { error?: string }
        if (!response.ok) throw new Error(data.error ?? "Unable to load registrations.")
        if (active) setResult(data)
      })
      .catch((requestError: unknown) => {
        console.error("Event registration list request failed.", requestError)
        if (active) setError(requestError instanceof Error ? requestError.message : "We could not load registrations.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [eventId, page, query, sort, status])

  const updateRegistration = async (registrationId: string, action: "promote" | "remove" | "resend") => {
    setError(null)
    try {
      const response = await fetch(
        action === "resend"
          ? `/api/admin/events/${eventId}/registrations/${registrationId}/resend`
          : `/api/admin/events/${eventId}/registrations/${registrationId}`,
        action === "remove"
          ? { method: "DELETE" }
          : {
              method: action === "resend" ? "POST" : "PATCH",
              headers: action === "promote" ? { "Content-Type": "application/json" } : undefined,
              body: action === "promote" ? JSON.stringify({ action }) : undefined,
            }
      )
      const responseData = await response.json() as { error?: string }
      if (!response.ok) {
        setError(responseData.error ?? "Unable to update this registration.")
        return
      }
      await load()
    } catch (requestError) {
      console.error("Event registration action failed.", requestError)
      setError("We could not complete that action. Please try again.")
    }
  }

  const addManualRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setManualError(null)
    const formData = new FormData(event.currentTarget)
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      organization: String(formData.get("organization") ?? ""),
      answers: manualAnswers,
    }
    try {
      const response = await fetch(`/api/admin/events/${eventId}/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await response.json() as { error?: string }
      if (!response.ok) {
        setManualError(data.error ?? "Unable to add this attendee.")
        return
      }
      setManualAnswers({})
      setManualOpen(false)
      await load()
    } catch (requestError) {
      console.error("Manual attendee add request failed.", requestError)
      setManualError("We could not add this attendee. Please try again.")
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="attendees-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="attendees-heading" className="text-xl font-semibold text-foreground">Registrations</h2>
          {result ? (
            <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
              {result.counts.registered} registered · {result.counts.checkedIn} checked in · {result.counts.waitlisted} waitlisted
              {result.counts.remaining !== null ? ` · ${result.counts.remaining} remaining` : ""}
            </p>
          ) : null}
        </div>
        <Button type="button" variant="outline" onClick={() => setManualOpen((open) => !open)}>
          {manualOpen ? "Close" : "Add attendee"}
        </Button>
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <a href={`/api/admin/events/${eventId}/registrations/export.csv${exportQuery ? `?${exportQuery}` : ""}`} className="font-medium text-primary underline">Export filtered CSV</a>
        <Link href={`/admin/events/${eventId}/print${exportQuery ? `?${exportQuery}` : ""}`} className="font-medium text-primary underline">Print filtered attendee list</Link>
      </div>

      {manualOpen ? (
        <form onSubmit={addManualRegistration} className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-2" aria-label="Add attendee manually">
          <label className="space-y-1 text-sm">Name<input required name="name" className="h-10 w-full rounded-md border border-input bg-background px-3" /></label>
          <label className="space-y-1 text-sm">Email<input required name="email" type="email" className="h-10 w-full rounded-md border border-input bg-background px-3" /></label>
          <label className="space-y-1 text-sm">Phone (optional)<input name="phone" type="tel" className="h-10 w-full rounded-md border border-input bg-background px-3" /></label>
          <label className="space-y-1 text-sm">Department / organization<input name="organization" className="h-10 w-full rounded-md border border-input bg-background px-3" /></label>
          {questions.map((question) => (
            <label key={question.id} className="space-y-1 text-sm">
              {question.label}{question.required ? " *" : ""}
              {question.type === "dropdown" ? (
                <select required={question.required} value={typeof manualAnswers[question.id] === "string" ? String(manualAnswers[question.id]) : ""} onChange={(event) => setManualAnswers((previous) => ({ ...previous, [question.id]: event.target.value }))} className="h-10 w-full rounded-md border border-input bg-background px-3">
                  <option value="">Select</option>{question.options.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : question.type === "checkbox" ? (
                <input type="checkbox" required={question.required} checked={manualAnswers[question.id] === true} onChange={(event) => setManualAnswers((previous) => ({ ...previous, [question.id]: event.target.checked }))} className="ml-2 size-4 accent-primary" />
              ) : (
                <input maxLength={500} required={question.required} value={typeof manualAnswers[question.id] === "string" ? String(manualAnswers[question.id]) : ""} onChange={(event) => setManualAnswers((previous) => ({ ...previous, [question.id]: event.target.value }))} className="h-10 w-full rounded-md border border-input bg-background px-3" />
              )}
            </label>
          ))}
          {manualError ? <p className="text-sm text-destructive md:col-span-2" role="alert">{manualError}</p> : null}
          <Button type="submit" className="md:col-span-2">Add registration</Button>
        </form>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <form onSubmit={(event) => { event.preventDefault(); setLoading(true); setPage(1); setQuery(search.trim()) }} className="flex min-w-[240px] flex-1 gap-2">
          <label htmlFor="registration-search" className="sr-only">Search name or email</label>
          <input id="registration-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or email" className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
        <label className="sr-only" htmlFor="registration-status">Filter by status</label>
        <select id="registration-status" value={status} onChange={(event) => { setLoading(true); setPage(1); setStatus(event.target.value) }} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="ALL">All statuses</option><option value="CONFIRMED">Confirmed</option><option value="WAITLISTED">Waitlisted</option><option value="CHECKED_IN">Checked in</option><option value="CANCELLED">Cancelled</option>
        </select>
        <label className="sr-only" htmlFor="registration-sort">Sort registrations</label>
        <select id="registration-sort" value={sort} onChange={(event) => { setLoading(true); setPage(1); setSort(event.target.value) }} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="createdAt">Oldest first</option><option value="name">Name</option><option value="status">Status</option>
        </select>
      </div>

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      {loading && !result ? <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground" role="status">Loading registrations...</p> : null}
      {!loading && result?.registrations.length === 0 ? <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">No registrations match these filters.</p> : null}

      {result?.registrations.length ? (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-muted/60 text-muted-foreground"><tr><th className="px-3 py-3">Attendee</th><th className="px-3 py-3">Organization / phone</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Answers</th><th className="px-3 py-3">Actions</th></tr></thead>
            <tbody>
              {result.registrations.map((registration) => (
                <tr key={registration.id} className="border-t border-border align-top">
                  <td className="px-3 py-3"><p className="font-medium text-foreground">{registration.name}</p><p className="text-xs text-muted-foreground">{registration.email}</p></td>
                  <td className="px-3 py-3 text-muted-foreground">{registration.organization || "—"}<br />{registration.phone || "—"}</td>
                  <td className="px-3 py-3 text-muted-foreground">{registration.status.replace("_", " ")}{registration.checkedInAt ? <span className="block text-xs">{new Date(registration.checkedInAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span> : null}</td>
                  <td className="max-w-56 px-3 py-3 text-xs text-muted-foreground">{registration.answers ? JSON.stringify(registration.answers) : "—"}</td>
                  <td className="px-3 py-3"><div className="flex flex-wrap gap-2">
                    {registration.status === "WAITLISTED" ? <Button type="button" size="sm" variant="outline" onClick={() => void updateRegistration(registration.id, "promote")}>Promote</Button> : null}
                    {registration.status !== "CANCELLED" ? <Button type="button" size="sm" variant="outline" onClick={() => void updateRegistration(registration.id, "resend")}>Resend</Button> : null}
                    {registration.status === "CONFIRMED" || registration.status === "WAITLISTED" ? <Button type="button" size="sm" variant="outline" onClick={() => void updateRegistration(registration.id, "remove")}>Remove</Button> : null}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {result && result.pagination.pages > 1 ? (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Page {result.pagination.page} of {result.pagination.pages}</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((value) => value - 1) }}>Previous</Button>
            <Button type="button" size="sm" variant="outline" disabled={page >= result.pagination.pages || loading} onClick={() => { setLoading(true); setPage((value) => value + 1) }}>Next</Button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
