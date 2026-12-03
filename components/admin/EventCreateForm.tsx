"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import type { EventQuestion } from "@/lib/events/validation"
import { eventInputSchema } from "@/lib/events/validation"

type EventFormState = {
  title: string
  slug: string
  description: string
  startAt: string
  endAt: string
  venue: string
  onlineUrl: string
  category: "BIRDWATCH" | "CLEANUP" | "TALK" | "WORKSHOP" | "COMPETITION" | "OTHER"
  capacity: string
  coverImageUrl: string
  visibility: "PUBLIC" | "RVU_ONLY"
  status: "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED"
  registrationOpensAt: string
  registrationClosesAt: string
  confirmationMessage: string
  waitlistEnabled: boolean
  customQuestions: EventQuestion[]
  tags: string
  isFeatured: boolean
}

export type InitialEvent = Omit<EventFormState, "capacity" | "tags"> & {
  capacity: number | null
  tags: string[]
}

const emptyForm: EventFormState = {
  title: "",
  slug: "",
  description: "",
  startAt: "",
  endAt: "",
  venue: "",
  onlineUrl: "",
  category: "OTHER",
  capacity: "",
  coverImageUrl: "",
  visibility: "RVU_ONLY",
  status: "DRAFT",
  registrationOpensAt: "",
  registrationClosesAt: "",
  confirmationMessage: "",
  waitlistEnabled: true,
  customQuestions: [],
  tags: "",
  isFeatured: false,
}

const fieldClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
const textAreaClass = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm"

export function EventCreateForm({
  eventId,
  initialEvent,
  nonRvuRegistrationCount = 0,
}: {
  eventId?: string
  initialEvent?: InitialEvent
  nonRvuRegistrationCount?: number
}) {
  const router = useRouter()
  const [form, setForm] = useState<EventFormState>(() => initialEvent
    ? { ...initialEvent, capacity: initialEvent.capacity?.toString() ?? "", tags: initialEvent.tags.join(", ") }
    : emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)

  const setField = <K extends keyof EventFormState>(key: K, value: EventFormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setWarning(null)

    const candidate = {
      ...form,
      capacity: form.capacity ? Number(form.capacity) : null,
      tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    }
    const parsed = eventInputSchema.safeParse(candidate)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the event details.")
      setLoading(false)
      return
    }

    try {
      const response = await fetch(eventId ? `/api/admin/events/${eventId}` : "/api/admin/events", {
        method: eventId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      })
      const result = await response.json() as { error?: string; warning?: string | null; event?: { id: string } }
      if (!response.ok || !result.event) {
        setError(result.error ?? "Unable to save the event.")
        return
      }
      if (result.warning) setWarning(result.warning)
      router.push(`/admin/events/${result.event.id}`)
      router.refresh()
    } catch (requestError) {
      console.error("Event save request failed.", requestError)
      setError("We could not reach the event service. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const addQuestion = (type: EventQuestion["type"]) => {
    const id = `q-${crypto.randomUUID()}`
    const question: EventQuestion = type === "dropdown"
      ? { id, label: "", type, required: false, options: ["Option 1"] }
      : { id, label: "", type, required: false }
    setField("customQuestions", [...form.customQuestions, question])
  }

  const updateQuestion = (id: string, update: Partial<EventQuestion>) => {
    setField("customQuestions", form.customQuestions.map((question) =>
      question.id === id ? { ...question, ...update } as EventQuestion : question
    ))
  }

  const previewMessage = form.confirmationMessage
    .replaceAll("{{name}}", "Alex")
    .replaceAll("{{eventTitle}}", form.title || "Event title")
    .replaceAll("{{date}}", form.startAt ? new Date(`${form.startAt}:00+05:30`).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Event date")
    .replaceAll("{{venue}}", form.venue || form.onlineUrl || "Event venue")

  return (
    <form onSubmit={submit} className="space-y-6 rounded-xl border border-border bg-card p-5" noValidate>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium text-foreground">Title</label>
          <input
            id="title"
            value={form.title}
            onChange={(event) => {
              const title = event.target.value
              setField("title", title)
              if (!eventId) setField("slug", title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-"))
            }}
            required
            maxLength={120}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="slug" className="mb-1 block text-sm font-medium text-foreground">Shareable URL slug</label>
          <input id="slug" value={form.slug} onChange={(event) => setField("slug", event.target.value)} required className={fieldClass} />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="description" className="mb-1 block text-sm font-medium text-foreground">Description</label>
          <textarea id="description" value={form.description} onChange={(event) => setField("description", event.target.value)} required rows={5} maxLength={80_000} className={textAreaClass} />
        </div>
        <div>
          <label htmlFor="startAt" className="mb-1 block text-sm font-medium text-foreground">Start date and time (IST)</label>
          <input id="startAt" type="datetime-local" value={form.startAt} onChange={(event) => setField("startAt", event.target.value)} required className={fieldClass} />
        </div>
        <div>
          <label htmlFor="endAt" className="mb-1 block text-sm font-medium text-foreground">End date and time (IST)</label>
          <input id="endAt" type="datetime-local" value={form.endAt} onChange={(event) => setField("endAt", event.target.value)} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="venue" className="mb-1 block text-sm font-medium text-foreground">Venue</label>
          <input id="venue" value={form.venue} onChange={(event) => setField("venue", event.target.value)} maxLength={240} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="onlineUrl" className="mb-1 block text-sm font-medium text-foreground">Online event link</label>
          <input id="onlineUrl" type="url" value={form.onlineUrl} onChange={(event) => setField("onlineUrl", event.target.value)} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="category" className="mb-1 block text-sm font-medium text-foreground">Category</label>
          <select id="category" value={form.category} onChange={(event) => setField("category", event.target.value as EventFormState["category"])} className={fieldClass}>
            <option value="BIRDWATCH">Birdwatch</option><option value="CLEANUP">Cleanup</option><option value="TALK">Talk</option><option value="WORKSHOP">Workshop</option><option value="COMPETITION">Competition</option><option value="OTHER">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="capacity" className="mb-1 block text-sm font-medium text-foreground">Capacity (blank means unlimited)</label>
          <input id="capacity" type="number" min={1} value={form.capacity} onChange={(event) => setField("capacity", event.target.value)} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="coverImageUrl" className="mb-1 block text-sm font-medium text-foreground">Cover image URL (Cloudinary)</label>
          <input id="coverImageUrl" type="url" value={form.coverImageUrl} onChange={(event) => setField("coverImageUrl", event.target.value)} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="tags" className="mb-1 block text-sm font-medium text-foreground">Tags (comma-separated)</label>
          <input id="tags" value={form.tags} onChange={(event) => setField("tags", event.target.value)} className={fieldClass} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="visibility" className="mb-1 block text-sm font-medium text-foreground">Who can register?</label>
          <select id="visibility" value={form.visibility} onChange={(event) => setField("visibility", event.target.value as EventFormState["visibility"])} className={fieldClass}>
            <option value="PUBLIC">Open to everyone</option><option value="RVU_ONLY">RVU members only</option>
          </select>
          {form.visibility === "RVU_ONLY" && nonRvuRegistrationCount > 0 ? (
            <p className="mt-2 text-xs text-amber-800" role="status">
              {nonRvuRegistrationCount} existing registration(s) use a non-RVU email. They will be retained if you change visibility.
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="status" className="mb-1 block text-sm font-medium text-foreground">Event status</label>
          <select id="status" value={form.status} onChange={(event) => setField("status", event.target.value as EventFormState["status"])} className={fieldClass}>
            <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="CANCELLED">Cancelled</option><option value="COMPLETED">Completed</option>
          </select>
        </div>
        <div>
          <label htmlFor="registrationOpensAt" className="mb-1 block text-sm font-medium text-foreground">Registration opens (IST)</label>
          <input id="registrationOpensAt" type="datetime-local" value={form.registrationOpensAt} onChange={(event) => setField("registrationOpensAt", event.target.value)} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="registrationClosesAt" className="mb-1 block text-sm font-medium text-foreground">Registration closes (IST)</label>
          <input id="registrationClosesAt" type="datetime-local" value={form.registrationClosesAt} onChange={(event) => setField("registrationClosesAt", event.target.value)} className={fieldClass} />
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" checked={form.waitlistEnabled} onChange={(event) => setField("waitlistEnabled", event.target.checked)} className="size-4 accent-primary" />
          Enable waitlist when full
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" checked={form.isFeatured} onChange={(event) => setField("isFeatured", event.target.checked)} className="size-4 accent-primary" />
          Feature on the homepage
        </label>
      </div>

      <section className="space-y-3 rounded-lg border border-border p-4" aria-labelledby="questions-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 id="questions-title" className="font-semibold text-foreground">Registration questions</h2><p className="text-xs text-muted-foreground">Optional short text, dropdown, or checkbox questions.</p></div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => addQuestion("short_text")}>Add text</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => addQuestion("dropdown")}>Add dropdown</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => addQuestion("checkbox")}>Add checkbox</Button>
          </div>
        </div>
        {form.customQuestions.map((question) => (
          <div key={question.id} className="grid grid-cols-1 gap-3 rounded-md bg-muted/50 p-3 md:grid-cols-[1fr_auto_auto]">
            <div className="space-y-2">
              <label htmlFor={`question-${question.id}`} className="block text-xs font-medium text-foreground">Question label</label>
              <input id={`question-${question.id}`} value={question.label} onChange={(event) => updateQuestion(question.id, { label: event.target.value })} maxLength={160} className={fieldClass} />
              {question.type === "dropdown" ? (
                <div>
                  <label htmlFor={`options-${question.id}`} className="block text-xs font-medium text-foreground">Options (comma-separated)</label>
                  <input id={`options-${question.id}`} value={question.options.join(", ")} onChange={(event) => updateQuestion(question.id, { options: event.target.value.split(",").map((option) => option.trim()).filter(Boolean) })} className={fieldClass} />
                </div>
              ) : null}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={question.required} onChange={(event) => updateQuestion(question.id, { required: event.target.checked })} className="size-4 accent-primary" />
              Required
            </label>
            <Button type="button" variant="outline" onClick={() => setField("customQuestions", form.customQuestions.filter((item) => item.id !== question.id))}>Remove</Button>
          </div>
        ))}
      </section>

      <section className="space-y-2 rounded-lg border border-border p-4">
        <label htmlFor="confirmationMessage" className="block text-sm font-semibold text-foreground">Confirmation email message</label>
        <p className="text-xs text-muted-foreground">Supported placeholders: {"{{name}}"}, {"{{eventTitle}}"}, {"{{date}}"}, {"{{venue}}"}</p>
        <textarea id="confirmationMessage" rows={4} maxLength={5000} value={form.confirmationMessage} onChange={(event) => setField("confirmationMessage", event.target.value)} className={textAreaClass} />
        <div className="rounded-md bg-muted/60 p-3 text-sm text-muted-foreground" aria-live="polite">
          <span className="font-medium text-foreground">Preview: </span>{previewMessage || "Your message will appear here."}
        </div>
      </section>

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      {warning ? <p className="text-sm text-amber-800" role="status">{warning}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={loading}>{loading ? "Saving..." : eventId ? "Save event" : "Create event"}</Button>
      </div>
    </form>
  )
}
