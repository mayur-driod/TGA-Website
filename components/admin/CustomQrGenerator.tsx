"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { downloadQrFile } from "@/lib/qr-download"

export function CustomQrGenerator() {
  const [url, setUrl] = useState("")
  const [theme, setTheme] = useState<"light" | "dark">("light")
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)

  const download = async (format: "png" | "svg") => {
    setError(null)
    if (!url.trim()) {
      setError("Enter the link you want the QR code to open.")
      return
    }

    setDownloading(true)
    try {
      await downloadQrFile(
        "/api/admin/qr",
        `custom-link-qr.${format}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, format, theme }),
        },
      )
    } catch (downloadError) {
      console.error(`Failed to download the custom link QR (${format}).`, downloadError)
      setError(downloadError instanceof Error ? downloadError.message : "Unable to download the QR code.")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5" aria-labelledby="custom-qr-title">
      <div>
        <h2 id="custom-qr-title" className="font-semibold text-foreground">Link QR code</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste a complete http or https link. The QR opens that link directly and does not create an event signup.
        </p>
      </div>
      <label className="block text-sm">
        Link
        <input
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          maxLength={2048}
          placeholder="https://forms.example.com/signup"
          className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3"
          autoComplete="url"
        />
      </label>
      <label className="block text-sm">
        Variant
        <select
          value={theme}
          onChange={(event) => setTheme(event.target.value as "light" | "dark")}
          className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={() => void download("png")} disabled={downloading}>
          {downloading ? "Preparing..." : "PNG"}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => void download("svg")} disabled={downloading}>
          {downloading ? "Preparing..." : "SVG"}
        </Button>
      </div>
    </section>
  )
}
