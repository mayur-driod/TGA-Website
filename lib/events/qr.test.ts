import jsQR from "jsqr"
import sharp from "sharp"
import { describe, expect, it } from "vitest"

import { createEventSignupUrl, createQrPng, createQrSvg } from "./qr"

describe("event signup QR generation", () => {
  it.each([
    ["PNG", async (url: string) => createQrPng(url, false, 1200)],
    ["SVG", async (url: string) => Buffer.from(await createQrSvg(url, false, 1200))],
  ])("keeps the signup-page URL and optional poster source decodable as %s", async (_format, generate) => {
    const url = createEventSignupUrl("spring-bird-walk", "poster")
    const image = await generate(url)
    const { data, info } = await sharp(image).png().ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height)
    const decodedUrl = decoded?.data ? new URL(decoded.data) : null

    expect(decodedUrl?.pathname).toBe("/events/spring-bird-walk")
    expect(decodedUrl?.searchParams.get("src")).toBe("poster")
  })
})
