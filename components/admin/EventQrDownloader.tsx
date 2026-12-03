"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { downloadQrFile } from "@/lib/qr-download"

export function EventQrDownloader({
  eventId,
  eventSlug,
  status,
}: {
  eventId: string
  eventSlug: string
  status: "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED"
}) {
  const [theme, setTheme] = useState<"light" | "dark">("light")
  const [source, setSource] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const canDownload = status === "DRAFT" || status === "PUBLISHED"

  const download = async (format: "png" | "svg") => {
    setError(null)
    if (!canDownload) {
      setError("Signup QRs are unavailable for cancelled or completed events.")
      return
    }
    const params = new URLSearchParams({ format, theme })
    if (source.trim()) params.set("src", source.trim())
    setDownloading(true)
    try {
      await downloadQrFile(`/api/admin/events/${eventId}/qr?${params}`, `${eventSlug}-signup-qr.${format}`)
    } catch (downloadError) {
      console.error(`Failed to download the event signup QR (${format}).`, downloadError)
      setError(downloadError instanceof Error ? downloadError.message : "Unable to download the event signup QR.")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4" aria-labelledby="event-signup-qr-title">
      <div>
        <h2 id="event-signup-qr-title" className="font-semibold text-foreground">Poster signup QR</h2>
        <p className="mt-1 text-sm text-muted-foreground">This code opens the event details and signup form at /events/{eventSlug}. Add it to your posters.</p>
      </div>
      <label className="block text-sm">
        Variant
        <select value={theme} onChange={(event) => setTheme(event.target.value as "light" | "dark")} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3">
          <option value="light">Light</option><option value="dark">Dark</option>
        </select>
      </label>
      <label className="block text-sm">
        Optional poster source tag
        <input value={source} onChange={(event) => setSource(event.target.value)} maxLength={50} placeholder="poster" className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" />
      </label>
      {status === "DRAFT" ? (
        <p className="text-sm text-muted-foreground" role="status">
          You can download this QR for poster design now. The event page will be publicly accessible after you publish it.
        </p>
      ) : null}
      {!canDownload ? <p className="text-sm text-muted-foreground" role="status">Signup QRs are unavailable for cancelled or completed events.</p> : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={() => void download("png")} disabled={!canDownload || downloading}>{downloading ? "Preparing..." : "PNG"}</Button>
        <Button type="button" size="sm" variant="outline" onClick={() => void download("svg")} disabled={!canDownload || downloading}>{downloading ? "Preparing..." : "SVG"}</Button>
      </div>
    </section>
  )
}
