import { describe, expect, it } from 'vitest'
import { computeSiteStats, upcomingEvents, type Site } from '@/entities/site'

function site(overrides: Partial<Site>): Site {
  return {
    id: Math.random().toString(36).slice(2), boardId: 'b', title: 'Site', city: '', niche: '',
    stage: 'collect', status: 'active', price: null, closedAt: null, brief: '', notes: '',
    yandexUrl: '', gisUrl: '', oldUrl: '', draftUrl: '', prodUrl: '', order: 0,
    createdAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-01T10:00:00.000Z', events: [], items: [],
    ...overrides,
  }
}

describe('computeSiteStats', () => {
  const now = new Date('2026-11-30T12:00:00')

  it('считает заработок, средний чек, конверсию и срок до продажи', () => {
    const stats = computeSiteStats([
      site({ status: 'sold', price: 30000, niche: 'Стоматология', closedAt: '2026-11-11T10:00:00.000Z' }),
      site({ status: 'sold', price: 20000, niche: 'Салон', closedAt: '2026-10-21T10:00:00.000Z', createdAt: '2026-10-01T10:00:00.000Z' }),
      site({ status: 'refused', niche: 'Салон' }),
      site({ stage: 'show', niche: 'Салон' }),
      site({ stage: 'show' }),
    ], now)

    expect(stats).toMatchObject({ total: 5, active: 2, sold: 2, refused: 1, earned: 50000, averageCheck: 25000, averageDaysToSale: 15 })
    expect(stats.conversion).toBeCloseTo(2 / 3)
    expect(stats.byMonth).toHaveLength(12)
    expect(stats.byMonth.at(-1)).toEqual({ month: '2026-11', earned: 30000, sold: 1 })
    expect(stats.byMonth.at(-2)).toEqual({ month: '2026-10', earned: 20000, sold: 1 })
  })

  it('без продаж и отказов — пустые показатели вместо нулей', () => {
    const stats = computeSiteStats([site({})], now)
    expect(stats).toMatchObject({ earned: 0, averageCheck: null, conversion: null, averageDaysToSale: null })
  })
})

describe('upcomingEvents', () => {
  it('только невыполненные встречи сайтов в работе, по времени, с пометкой просрочки', () => {
    const now = new Date('2026-11-30T12:00:00.000Z')
    const event = (id: string, at: string, done = false) => ({ id, siteId: 's', at, title: '', done, createdAt: at })

    const events = upcomingEvents([
      site({ title: 'A', events: [event('late', '2026-11-29T08:00:00.000Z'), event('done', '2026-12-01T08:00:00.000Z', true)] }),
      site({ title: 'B', events: [event('next', '2026-12-02T08:00:00.000Z')] }),
      site({ title: 'C', status: 'sold', events: [event('sold', '2026-12-01T08:00:00.000Z')] }),
    ], now)

    expect(events.map(e => [e.id, e.site.title, e.overdue])).toEqual([['late', 'A', true], ['next', 'B', false]])
  })
})
