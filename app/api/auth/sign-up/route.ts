import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"

import { db } from "@/lib/db"

const signUpSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
})

export async function POST(request: NextRequest) {
  // Temporarily disabled with the contact limiter while the Upstash database is unavailable.
  const rateLimitHeaders = {}

  const payload = await request.json().catch(() => null)
  const parsed = signUpSchema.safeParse(payload)

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_INPUT",
        message: "Please provide a valid name and email address.",
      },
      {
        status: 400,
        headers: rateLimitHeaders,
      }
    )
  }

  const normalizedEmail = parsed.data.email.toLowerCase()

  try {
    const user = await db.user.upsert({
      where: {
        email: normalizedEmail,
      },
      create: {
        email: normalizedEmail,
        name: parsed.data.name,
      },
      // Do not overwrite existing profiles before ownership is verified via magic link.
      update: {},
      select: {
        id: true,
      },
    })

    await db.account.upsert({
      where: {
        provider_providerAccountId: {
          provider: "nodemailer",
          providerAccountId: normalizedEmail,
        },
      },
      update: {
        userId: user.id,
        type: "email",
      },
      create: {
        userId: user.id,
        type: "email",
        provider: "nodemailer",
        providerAccountId: normalizedEmail,
      },
      select: {
        id: true,
      },
    })

    return NextResponse.json(
      {
        ok: true,
      },
      {
        status: 200,
        headers: rateLimitHeaders,
      }
    )
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "SIGNUP_FAILED",
        message: "We couldn't create your account right now. Please try again.",
      },
      {
        status: 500,
        headers: rateLimitHeaders,
      }
    )
  }
}
