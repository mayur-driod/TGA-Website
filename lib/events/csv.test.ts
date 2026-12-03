import { describe, expect, it } from "vitest"

import { createCsv, escapeCsvCell } from "./csv"

describe("CSV export safety", () => {
  it("quotes fields and neutralizes formula-leading content", () => {
    expect(escapeCsvCell('=HYPERLINK("https://example.test")')).toBe('"\'=HYPERLINK(""https://example.test"")"')
    expect(escapeCsvCell("  +SUM(A1:A2)")).toBe('"\'  +SUM(A1:A2)"')
    expect(escapeCsvCell("a,b")).toBe('"a,b"')
  })

  it("includes the UTF-8 BOM and CRLF rows for spreadsheet compatibility", () => {
    expect(createCsv(["Name"], [["Birdwatcher"]])).toBe("\uFEFF\"Name\"\r\n\"Birdwatcher\"\r\n")
  })
})
