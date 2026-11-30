import { z } from 'zod'

export const SITE_STAGES = ['collect', 'build', 'show', 'edits'] as const
export const SITE_STATUSES = ['active', 'sold', 'refused'] as const
export const SITE_ITEM_KINDS = ['question', 'edit'] as const

const text = (max: number) => z.string().trim().max(max)
const url = z.string().trim().max(2000)

export const CreateSiteSchema = z.object({
  title: z.string().trim().min(1).max(120),
  city: text(120).optional(),
  niche: text(120).optional(),
})

export const UpdateSiteSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  city: text(120).optional(),
  niche: text(120).optional(),
  stage: z.enum(SITE_STAGES).optional(),
  brief: text(20_000).optional(),
  notes: text(20_000).optional(),
  yandexUrl: url.optional(),
  gisUrl: url.optional(),
  oldUrl: url.optional(),
  draftUrl: url.optional(),
  prodUrl: url.optional(),
})

/** Продажа, отказ или возврат в работу */
export const SiteStatusSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('active') }),
  z.object({ status: z.literal('refused'), closedAt: z.coerce.date().optional() }),
  z.object({ status: z.literal('sold'), price: z.number().int().min(0).max(100_000_000), closedAt: z.coerce.date().optional() }),
])

export const MoveSiteSchema = z.object({
  fromIndex: z.number().int(),
  toIndex: z.number().int(),
})

export const CreateSiteEventSchema = z.object({
  at: z.coerce.date(),
  title: text(200).optional(),
})

export const UpdateSiteEventSchema = z.object({
  at: z.coerce.date().optional(),
  title: text(200).optional(),
  done: z.boolean().optional(),
})

export const CreateSiteItemSchema = z.object({
  kind: z.enum(SITE_ITEM_KINDS),
  content: z.string().trim().min(1).max(2000),
})

export const UpdateSiteItemSchema = z.object({
  content: z.string().trim().min(1).max(2000).optional(),
  done: z.boolean().optional(),
})
