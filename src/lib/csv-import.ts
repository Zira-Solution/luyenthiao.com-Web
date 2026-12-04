/** RFC-4180 style CSV parser supporting quoted newlines, escaped quotes (`""`), and UTF-8 BOM. */
export function parseCsvMatrix(raw: string): string[][] {
  const input = raw.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]!
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\r') {
      if (input[i + 1] === '\n') i += 1
      row.push(cell)
      if (row.some((c) => c.trim() !== '')) rows.push(row)
      row = []
      cell = ''
    } else if (ch === '\n') {
      row.push(cell)
      if (row.some((c) => c.trim() !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }

  row.push(cell)
  if (row.some((c) => c.trim() !== '')) rows.push(row)
  return rows
}

export function parseCsvRecords(raw: string): Record<string, string>[] {
  const matrix = parseCsvMatrix(raw)
  if (matrix.length < 2) return []
  const headers = matrix[0]!.map((h) => h.trim())
  const records: Record<string, string>[] = []

  for (let r = 1; r < matrix.length; r += 1) {
    const cells = matrix[r]!
    const record: Record<string, string> = {}
    for (let c = 0; c < headers.length; c += 1) {
      const key = headers[c]
      if (!key) continue
      record[key] = (cells[c] ?? '').trim()
    }
    records.push(record)
  }
  return records
}

/** Parse either a JSON array (or `{ items: [...] }`) or CSV with a header row. */
export function parseTabularOrJsonInput(raw: string): unknown[] {
  const trimmed = raw.trim().replace(/^\uFEFF/, '')
  if (!trimmed) return []
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed: unknown = JSON.parse(trimmed)
    if (Array.isArray(parsed)) return parsed
    if (parsed && typeof parsed === 'object' && 'items' in parsed) {
      const items = (parsed as { items?: unknown }).items
      if (Array.isArray(items)) return items
    }
    throw new Error('JSON phải là mảng `[...]` hoặc object `{ "items": [...] }`.')
  }
  return parseCsvRecords(trimmed)
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/csv;charset=utf-8'): void {
  const bom = mimeType.includes('csv') ? '\uFEFF' : ''
  const blob = new Blob([bom, content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
