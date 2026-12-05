import { z } from '@/lib/zod'

export const r2UploadItemSchema = z.object({
  key: z.string(),
  url: z.string(),
  name: z.string(),
  kind: z.enum(['image', 'audio']),
  size: z.number(),
  lastModified: z.string().nullable(),
})

export const r2ListResponseSchema = z.object({
  configured: z.boolean(),
  items: z.array(r2UploadItemSchema),
  nextCursor: z.string().nullable(),
})

export const r2UploadResultSchema = z.object({
  url: z.string(),
})

export const mediaUsageScanSchema = z.object({
  configured: z.boolean(),
  totalScanned: z.number(),
  usedCount: z.number(),
  orphanCount: z.number(),
  totalOrphanBytes: z.number(),
  excludedRecCount: z.number(),
  usageByKey: z.record(z.string(), z.array(z.string())).default({}),
  orphans: z.array(r2UploadItemSchema).default([]),
})

export const purgeOrphanMediaResultSchema = z.object({
  deletedCount: z.number(),
  skippedInUse: z.array(z.string()).default([]),
  failed: z.array(z.string()).default([]),
})

export type R2UploadItem = z.output<typeof r2UploadItemSchema>
export type R2ListResponse = z.output<typeof r2ListResponseSchema>
export type MediaUsageScan = z.output<typeof mediaUsageScanSchema>
export type PurgeOrphanMediaResult = z.output<typeof purgeOrphanMediaResultSchema>
