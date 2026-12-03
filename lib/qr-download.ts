"use client"

export async function downloadQrFile(endpoint: string, filename: string, requestInit?: RequestInit) {
  const response = await fetch(endpoint, requestInit)
  if (!response.ok) {
    const data = await response.json().catch(() => null) as { error?: string } | null
    throw new Error(data?.error ?? `QR download failed (${response.status}).`)
  }

  const image = await response.blob()
  const imageUrl = URL.createObjectURL(image)
  const link = document.createElement("a")
  link.href = imageUrl
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000)
}
