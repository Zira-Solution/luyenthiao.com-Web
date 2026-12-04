import { describe, expect, it } from 'vitest'

import { parseCsvRecords, parseTabularOrJsonInput } from '@/lib/csv-import'

describe('csv-import helpers', () => {
  it('parses quoted CSV fields with escaped quotes and BOM safely', () => {
    const raw =
      '\uFEFFword,meaningVi,exampleEn\r\n"hello, world","xin chào","She said ""Hi!"""\r\napple,quả táo,An apple\r\n'
    const records = parseCsvRecords(raw)
    expect(records).toEqual([
      { word: 'hello, world', meaningVi: 'xin chào', exampleEn: 'She said "Hi!"' },
      { word: 'apple', meaningVi: 'quả táo', exampleEn: 'An apple' },
    ])
  })

  it('supports JSON array, { items } wrapper, or CSV automatically', () => {
    expect(parseTabularOrJsonInput('[{"a":1}]')).toEqual([{ a: 1 }])
    expect(parseTabularOrJsonInput('{"items":[{"b":2}]}')).toEqual([{ b: 2 }])
    expect(parseTabularOrJsonInput('word,meaningVi\ncat,con mèo')).toEqual([
      { word: 'cat', meaningVi: 'con mèo' },
    ])
  })
})
