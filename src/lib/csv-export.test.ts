import { describe, expect, it } from 'vitest'

import { buildCsvString, escapeCsvCell } from '@/lib/csv-export'

describe('csv-export', () => {
  it('escapes quotes, commas, newlines, and neutralizes formula injection prefixes', () => {
    expect(escapeCsvCell('Nguyễn Văn An')).toBe('Nguyễn Văn An')
    expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""')
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"')
    expect(escapeCsvCell('+1234')).toBe("'+1234")
    expect(escapeCsvCell('-50')).toBe("'-50")
    expect(escapeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)")
    expect(escapeCsvCell(null)).toBe('')
  })

  it('builds UTF-8 BOM prefixed CRLF CSV output', () => {
    const csv = buildCsvString(
      ['Tài khoản', 'Điểm'],
      [
        ['an', 95],
        ['=evil', 'Rất tốt, cần giữ'],
      ],
    )
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv.slice(1).split('\r\n')).toEqual([
      'Tài khoản,Điểm',
      'an,95',
      '\'=evil,"Rất tốt, cần giữ"',
    ])
  })
})
