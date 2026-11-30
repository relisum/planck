import type {Site, SiteEvent} from '../model/site.types'

const DAY_MS = 24 * 60 * 60 * 1000

export interface MonthEarnings {
  /** YYYY-MM */
  month: string
  earned: number
  sold: number
}

export interface SiteStats {
  total: number
  active: number
  sold: number
  refused: number
  earned: number
  averageCheck: number | null
  /** Доля проданных среди сайтов с решением (продан или отказ) */
  conversion: number | null
  averageDaysToSale: number | null
  byMonth: MonthEarnings[]
}

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

/**
 * Последние `count` месяцев, включая текущий, — чтобы в графике не было дыр
 */
function lastMonths(now: Date, count: number) {
  return Array.from({ length: count }, (_, i) => monthKey(new Date(now.getFullYear(), now.getMonth() - count + 1 + i, 1)))
}

export function computeSiteStats(sites: Site[], now = new Date(), months = 12): SiteStats {
  const sold = sites.filter(site => site.status === 'sold')
  const refused = sites.filter(site => site.status === 'refused')
  const active = sites.filter(site => site.status === 'active')
  const earned = sold.reduce((sum, site) => sum + (site.price ?? 0), 0)

  const byMonth = lastMonths(now, months).map(month => ({ month, earned: 0, sold: 0 }))
  for (const site of sold) {
    if (!site.closedAt) continue
    const entry = byMonth.find(m => m.month === monthKey(new Date(site.closedAt!)))
    if (!entry) continue
    entry.sold++
    entry.earned += site.price ?? 0
  }

  const saleDays = sold
    .filter(site => site.closedAt)
    .map(site => (new Date(site.closedAt!).getTime() - new Date(site.createdAt).getTime()) / DAY_MS)

  const decided = sold.length + refused.length

  return {
    total: sites.length,
    active: active.length,
    sold: sold.length,
    refused: refused.length,
    earned,
    averageCheck: sold.length ? Math.round(earned / sold.length) : null,
    conversion: decided ? sold.length / decided : null,
    averageDaysToSale: saleDays.length ? Math.round(saleDays.reduce((a, b) => a + b, 0) / saleDays.length) : null,
    byMonth,
  }
}

export interface UpcomingEvent extends SiteEvent {
  site: Pick<Site, 'id' | 'title'>
  overdue: boolean
}

/**
 * Невыполненные встречи по сайтам в работе: сначала просроченные, затем ближайшие
 */
export function upcomingEvents(sites: Site[], now = new Date()): UpcomingEvent[] {
  return sites
    .filter(site => site.status === 'active')
    .flatMap(site => site.events
      .filter(event => !event.done)
      .map(event => ({ ...event, site: { id: site.id, title: site.title }, overdue: new Date(event.at) < now })))
    .sort((a, b) => a.at.localeCompare(b.at))
}

/** Ближайшая невыполненная встреча сайта (или самая старая просроченная) */
export function nextEvent(site: Site): SiteEvent | null {
  return site.events.find(event => !event.done) ?? null
}
