import { beforeEach, describe, expect, it, vi } from "vitest"

const { auth, createQrPng, createQrSvg } = vi.hoisted(() => ({
  auth: vi.fn(),
  createQrPng: vi.fn(),
  createQrSvg: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({ auth }))
vi.mock("@/lib/events/qr", () => ({ createQrPng, createQrSvg }))

import { POST } from "./route"

function makeRequest(body: unknown) {
  return new Request("https://example.test/api/admin/qr", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      host: "example.test",
      origin: "https://example.test",
    },
    body: JSON.stringify(body),
  })
}

describe("custom QR route", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    auth.mockResolvedValue({ user: { role: "ADMIN" } })
    createQrPng.mockResolvedValue(Buffer.from("png"))
    createQrSvg.mockResolvedValue("<svg></svg>")
  })

  it("generates branded PNG and SVG for an external link", async () => {
    const png = await POST(makeRequest({
      url: "https://forms.example.test/signup",
      format: "png",
      theme: "light",
    }))
    const svg = await POST(makeRequest({
      url: "https://forms.example.test/signup",
      format: "svg",
      theme: "dark",
    }))

    expect(png.status).toBe(200)
    expect(png.headers.get("content-type")).toBe("image/png")
    expect(svg.status).toBe(200)
    expect(svg.headers.get("content-type")).toContain("image/svg+xml")
    expect(createQrPng).toHaveBeenCalledWith("https://forms.example.test/signup", false, 2000)
    expect(createQrSvg).toHaveBeenCalledWith("https://forms.example.test/signup", true, 2000)
  })

  it.each(["javascript:alert(1)", "not a URL", "https://user:pass@example.test/signup"])(
    "rejects unsupported link %s",
    async (url) => {
      const response = await POST(makeRequest({ url, format: "png", theme: "light" }))

      expect(response.status).toBe(400)
      expect(createQrPng).not.toHaveBeenCalled()
    },
  )

  it("rejects links that exceed the QR payload size limit", async () => {
    const response = await POST(makeRequest({
      url: `https://example.test/${"x".repeat(1000)}`,
      format: "png",
      theme: "light",
    }))

    expect(response.status).toBe(400)
    expect(createQrPng).not.toHaveBeenCalled()
  })
})
