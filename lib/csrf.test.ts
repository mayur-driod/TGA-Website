import { describe, expect, it } from "vitest"

import { isSameOriginRequest } from "./csrf"

describe("same-origin request validation", () => {
  it("accepts matching Origin and Referer headers", () => {
    expect(isSameOriginRequest(new Request("https://tga.example/api/events", {
      method: "POST",
      headers: { Origin: "https://tga.example" },
    }))).toBe(true)
    expect(isSameOriginRequest(new Request("https://tga.example/api/events", {
      method: "POST",
      headers: { Referer: "https://tga.example/events" },
    }))).toBe(true)
  })

  it("uses the external host and protocol forwarded by the application proxy", () => {
    expect(isSameOriginRequest(new Request("http://next-internal/api/events", {
      method: "POST",
      headers: {
        Host: "tga.example",
        "x-forwarded-proto": "https",
        Origin: "https://tga.example",
      },
    }))).toBe(true)
  })

  it("rejects cross-origin and headerless requests", () => {
    expect(isSameOriginRequest(new Request("https://tga.example/api/events", {
      method: "POST",
      headers: { Origin: "https://attacker.example" },
    }))).toBe(false)
    expect(isSameOriginRequest(new Request("https://tga.example/api/events", { method: "POST" }))).toBe(false)
  })
})
