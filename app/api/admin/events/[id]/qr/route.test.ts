import { beforeEach, describe, expect, it, vi } from "vitest"

const { auth, findEvent, createQrPng, createQrSvg } = vi.hoisted(() => ({
  auth: vi.fn(),
  findEvent: vi.fn(),
  createQrPng: vi.fn(),
  createQrSvg: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({ auth }))
vi.mock("@/lib/db", () => ({ db: { event: { findUnique: findEvent } } }))
vi.mock("@/lib/events/qr", () => ({
  createEventSignupUrl: vi.fn(() => "https://example.test/events/sample"),
  createQrPng,
  createQrSvg,
}))

import { GET } from "./route"

describe("event signup QR route", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    auth.mockResolvedValue({ user: { role: "ADMIN" } })
    createQrPng.mockResolvedValue(Buffer.from("png"))
    createQrSvg.mockResolvedValue("<svg></svg>")
  })

  it("allows PNG and SVG downloads for draft events", async () => {
    findEvent.mockResolvedValue({ slug: "sample", status: "DRAFT" })

    const png = await GET(
      new Request("https://example.test/api/admin/events/id/qr?format=png&theme=light"),
      { params: Promise.resolve({ id: "id" }) },
    )
    const svg = await GET(
      new Request("https://example.test/api/admin/events/id/qr?format=svg&theme=light"),
      { params: Promise.resolve({ id: "id" }) },
    )

    expect(png.status).toBe(200)
    expect(png.headers.get("content-type")).toBe("image/png")
    expect(svg.status).toBe(200)
    expect(svg.headers.get("content-type")).toContain("image/svg+xml")
  })

  it.each(["CANCELLED", "COMPLETED"])("rejects QR downloads for %s events", async (status) => {
    findEvent.mockResolvedValue({ slug: "sample", status })

    const response = await GET(
      new Request("https://example.test/api/admin/events/id/qr?format=png&theme=light"),
      { params: Promise.resolve({ id: "id" }) },
    )

    expect(response.status).toBe(409)
    expect(createQrPng).not.toHaveBeenCalled()
  })
})
