const FORMULA_PREFIX_PATTERN = /^[\s\u00A0]*[=+\-@\t\r]/

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const raw =
    value instanceof Date
      ? value.toISOString()
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value)

  // Defend against CSV/Excel formula injection (CWE-1236) by prefixing an apostrophe.
  const neutralized = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}

export function buildCsvString(headers: readonly string[], rows: readonly unknown[][]): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',')
  const bodyLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
  return `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`
}

export function downloadCsvFile(
  filename: string,
  headers: readonly string[],
  rows: readonly unknown[][],
): void {
  const csvContent = buildCsvString(headers, rows)
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
