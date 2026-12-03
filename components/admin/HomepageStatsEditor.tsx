"use client"

import { useState } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/ui/button"

type Props = {
  activeParticipants: number | null
}

export function HomepageStatsEditor({ activeParticipants }: Props) {
  const [value, setValue] = useState(activeParticipants?.toString() ?? "")
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const parsedValue = value.trim() === "" ? null : Number(value)
    if (
      parsedValue !== null &&
      (!Number.isInteger(parsedValue) || parsedValue < 0 || parsedValue > 2_147_483_647)
    ) {
      setMessage({
        type: "error",
        text: "Enter a whole number from 0 to 2,147,483,647.",
      })
      return
    }

    setIsSaving(true)
    setMessage(null)

    try {
      const response = await fetch("/api/admin/homepage-stats", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeParticipants: parsedValue }),
      })
      const payload = (await response.json()) as {
        error?: string
        stats?: { activeParticipants: number | null }
      }

      if (!response.ok || !payload.stats) {
        setMessage({ type: "error", text: payload.error ?? "Could not save homepage metrics." })
        return
      }

      setValue(payload.stats.activeParticipants?.toString() ?? "")
      setMessage({ type: "success", text: "Homepage metric saved." })
    } catch {
      setMessage({ type: "error", text: "Could not reach the server. Please try again." })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold text-foreground">Homepage metrics</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Set active participants manually. The other homepage figures are sourced from completed events, iNaturalist, and partner records.
      </p>
      <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          Active participants
          <input
            type="number"
            min="0"
            max="2147483647"
            step="1"
            inputMode="numeric"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              setMessage(null)
            }}
            className="h-10 w-48 rounded-md border border-input bg-background px-3 text-sm"
            aria-describedby="active-participants-help"
          />
        </label>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : "Save metric"}
        </Button>
      </form>
      <p id="active-participants-help" className="mt-2 text-xs text-muted-foreground">
        Leave blank to show this figure as not set on the homepage.
      </p>
      {message ? (
        <p
          className={`mt-3 text-sm ${message.type === "error" ? "text-destructive" : "text-muted-foreground"}`}
          role={message.type === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  )
}
