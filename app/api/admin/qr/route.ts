import { NextResponse } from "next/server"

import { auth } from "@/lib/auth"
import { isSameOriginRequest } from "@/lib/csrf"
import { createQrPng, createQrSvg } from "@/lib/events/qr"
import { Permissions } from "@/lib/permissions"

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()
  if (!session?.user || !Permissions.canManageEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const rawBody = await request.text()
  if (rawBody.length > 4096) {
    return NextResponse.json({ error: "The QR request is too large." }, { status: 413 })
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "The QR request must contain valid JSON." }, { status: 400 })
    }
    throw error
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Provide a link, format, and variant." }, { status: 400 })
  }

  const values = body as Record<string, unknown>
  const format = values.format
  const theme = values.theme
  if (format !== "png" && format !== "svg") {
    return NextResponse.json({ error: "Choose PNG or SVG format." }, { status: 400 })
  }
  if (theme !== "light" && theme !== "dark") {
    return NextResponse.json({ error: "Choose the light or dark variant." }, { status: 400 })
  }
  if (typeof values.url !== "string" || !values.url.trim()) {
    return NextResponse.json({ error: "Enter the link you want the QR code to open." }, { status: 400 })
  }

  let targetUrl: URL
  try {
    targetUrl = new URL(values.url.trim())
  } catch (error) {
    if (error instanceof TypeError) {
      return NextResponse.json({ error: "Enter a complete http or https link." }, { status: 400 })
    }
    throw error
  }
  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:") {
    return NextResponse.json({ error: "Only http and https links are supported." }, { status: 400 })
  }
  if (targetUrl.username || targetUrl.password) {
    return NextResponse.json({ error: "Links containing a username or password are not supported." }, { status: 400 })
  }
  if (new TextEncoder().encode(targetUrl.toString()).length > 1000) {
    return NextResponse.json({ error: "The link is too long to encode as a QR code." }, { status: 400 })
  }

  const filename = `custom-link-qr.${format}`
  if (format === "svg") {
    const svg = await createQrSvg(targetUrl.toString(), theme === "dark", 2000)
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    })
  }

  const png = await createQrPng(targetUrl.toString(), theme === "dark", 2000)
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  })
}
