import { z } from '@/lib/zod'
import { optStr } from '@/schemas/admin-common'

export const grammarExampleSchema = z.object({
  en: z.string(),
  vi: z.string(),
})

export const grammarTopicSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  level: optStr('starters'),
  summary: optStr(),
  formula: optStr(),
  explanation: z.string(),
  examples: z.array(grammarExampleSchema).default([]),
  tips: optStr(),
  sortOrder: z.number().int().default(0),
  active: z.boolean().default(true),
})

export const grammarTopicListSchema = z.array(grammarTopicSchema)

export const pagedAdminGrammarSchema = z.object({
  items: z.array(grammarTopicSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
})

export type GrammarExample = z.output<typeof grammarExampleSchema>
export type GrammarTopic = z.output<typeof grammarTopicSchema>
export type PagedAdminGrammar = z.output<typeof pagedAdminGrammarSchema>

export interface GrammarSearchParams {
  q?: string
  level?: string
}

export interface SaveAdminGrammarInput {
  title: string
  level?: string
  summary?: string
  formula?: string
  explanation: string
  examples?: GrammarExample[]
  tips?: string
  sortOrder?: number
  active?: boolean
}
