import { NextResponse } from "next/server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { createEventSignupUrl, createQrPng, createQrSvg } from "@/lib/events/qr"
import { Permissions } from "@/lib/permissions"

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user || !Permissions.canManageEvents(session.user.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 })
  }

  const { id } = await context.params
  const event = await db.event.findUnique({ where: { id }, select: { slug: true, status: true } })
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 })
  }
  if (event.status === "CANCELLED" || event.status === "COMPLETED") {
    return NextResponse.json({ error: "Signup QRs are unavailable for cancelled or completed events." }, { status: 409 })
  }

  const url = new URL(request.url)
  const format = url.searchParams.get("format")
  const theme = url.searchParams.get("theme")
  const source = url.searchParams.get("src")?.trim()
  if (format !== "png" && format !== "svg") {
    return NextResponse.json({ error: "Choose PNG or SVG format." }, { status: 400 })
  }
  if (theme !== "light" && theme !== "dark") {
    return NextResponse.json({ error: "Choose the light or dark variant." }, { status: 400 })
  }
  if (source && !/^[a-zA-Z0-9_-]{1,50}$/.test(source)) {
    return NextResponse.json({ error: "The source tag may contain letters, numbers, hyphens, and underscores." }, { status: 400 })
  }

  const eventUrl = createEventSignupUrl(event.slug, source)
  const filename = `${event.slug}-signup-qr.${format}`

  if (format === "svg") {
    const svg = await createQrSvg(eventUrl, theme === "dark", 2000)
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    })
  }

  const png = await createQrPng(eventUrl, theme === "dark", 2000)
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  })
}
