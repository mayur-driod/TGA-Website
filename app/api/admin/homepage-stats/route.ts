import { NextResponse } from "next/server"
import { z } from "zod"

import { auth } from "@/lib/auth"
import { isSameOriginRequest } from "@/lib/csrf"
import { db } from "@/lib/db"
import { Permissions } from "@/lib/permissions"

const homepageStatsSchema = z.object({
  activeParticipants: z.number().int().min(0).max(2_147_483_647).nullable(),
})

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "This request could not be verified." }, { status: 403 })
  }
  const session = await auth()

  if (!session?.user || !Permissions.canManageTeam(session.user.role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "invalid-payload" }, { status: 400 })
  }

  const parsed = homepageStatsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-payload" }, { status: 400 })
  }

  try {
    const stats = await db.homepageStats.upsert({
      where: { id: "main" },
      create: { id: "main", activeParticipants: parsed.data.activeParticipants },
      update: { activeParticipants: parsed.data.activeParticipants },
      select: { activeParticipants: true },
    })

    return NextResponse.json({ stats })
  } catch (error) {
    console.error("[admin/homepage-stats] failed to save homepage metrics", error)
    return NextResponse.json({ error: "homepage-stats-storage-unavailable" }, { status: 500 })
  }
}
