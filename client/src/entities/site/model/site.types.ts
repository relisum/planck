import type {BoardRole} from "@/entities/board";

export const SITE_STAGES = ['collect', 'build', 'show', 'edits'] as const
export type SiteStage = typeof SITE_STAGES[number]

export type SiteStatus = 'active' | 'sold' | 'refused'
export type SiteItemKind = 'question' | 'edit'

export const SITE_LINK_FIELDS = ['yandexUrl', 'gisUrl', 'oldUrl', 'draftUrl', 'prodUrl'] as const
export type SiteLinkField = typeof SITE_LINK_FIELDS[number]

export interface SiteEvent {
  id: string
  siteId: string
  at: string
  title: string
  done: boolean
  createdAt: string
}

export interface SiteItem {
  id: string
  siteId: string
  kind: SiteItemKind
  content: string
  done: boolean
  order: number
  createdAt: string
}

export interface Site {
  id: string
  boardId: string
  title: string
  city: string
  niche: string
  stage: SiteStage
  status: SiteStatus
  price: number | null
  closedAt: string | null
  brief: string
  notes: string
  yandexUrl: string
  gisUrl: string
  oldUrl: string
  draftUrl: string
  prodUrl: string
  order: number
  createdAt: string
  updatedAt: string
  events: SiteEvent[]
  items: SiteItem[]
}

/** Поля, которые меняются обычной правкой (PATCH /freelance/sites/:id) */
export type SiteEditable = Partial<Pick<Site, 'title' | 'city' | 'niche' | 'stage' | 'brief' | 'notes' | SiteLinkField>>

export type SiteStatusChange =
  | { status: 'active' }
  | { status: 'refused'; closedAt?: string }
  | { status: 'sold'; price: number; closedAt?: string }

export interface FreelanceWorkspace {
  /** id скрытой доски: через неё работают участники и realtime */
  id: string
  role: BoardRole
  sites: Site[]
}
