export function escapeCsvCell(value: unknown) {
  let cell = value === null || value === undefined ? "" : String(value)
  if (/^[\t\r\n ]*[=+\-@]/.test(cell)) {
    cell = `'${cell}`
  }
  return `"${cell.replace(/"/g, '""')}"`
}

export function createCsv(headers: string[], rows: unknown[][]) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ]
  return `\uFEFF${lines.join("\r\n")}\r\n`
}
