import { Router } from 'express'
import { prisma } from '../db/client'
import { AppError } from '../middleware/errorHandler'
import { rebalanceIfNeeded } from '../utils/order'
import {
  requireBoardMember,
  requireSiteAccess,
  requireSiteEventAccess,
  requireSiteItemAccess,
} from '../utils/access'
import { notifyBoard } from '../realtime/events'
import {
  CreateSiteEventSchema,
  CreateSiteItemSchema,
  CreateSiteSchema,
  MoveSiteSchema,
  SiteStatusSchema,
  UpdateSiteEventSchema,
  UpdateSiteItemSchema,
  UpdateSiteSchema,
} from '../schemas/site.schemas'


export const freelanceRouter = Router()

const FREELANCE_COLOR = '#1D9E75'

const siteInclude = {
  events: { where: { deletedAt: null }, orderBy: { at: 'asc' } },
  items: { where: { deletedAt: null }, orderBy: { order: 'asc' } },
} as const

/**
 * Пространство раздела /freelance — скрытая доска kind = "freelance".
 * Если пользователя пригласили в чужое пространство, выбираем то, где больше сайтов
 * (своё пустое, созданное при первом заходе, не мешает). Нет ни одного — создаём.
 */
export async function resolveWorkspace(userId: string) {
  const memberships = await prisma.boardMember.findMany({
    where: { userId, board: { kind: 'freelance', deletedAt: null } },
    orderBy: { createdAt: 'asc' },
    include: {
      board: { select: { _count: { select: { sites: { where: { deletedAt: null } } } } } },
    },
  })

  if (memberships.length > 0) {
    const best = memberships.reduce((a, b) => b.board._count.sites > a.board._count.sites ? b : a)
    return { id: best.boardId, role: best.role }
  }

  const board = await prisma.board.create({
    data: {
      title: 'Freelance',
      color: FREELANCE_COLOR,
      order: 0,
      kind: 'freelance',
      userId,
      // order участника не важен: доска не попадает в сайдбар
      members: { create: { userId, role: 'owner', order: 0 } },
    },
  })

  return { id: board.id, role: 'owner' }
}

async function requireWorkspaceMember(boardId: string, userId: string) {
  const board = await prisma.board.findFirst({ where: { id: boardId, kind: 'freelance', deletedAt: null } })
  if (!board) throw new AppError(404, 'Board not found')
  await requireBoardMember(boardId, userId)
}

/**
 * /api/freelance
 * Пространство пользователя со всеми сайтами
 */
freelanceRouter.get('/', async (req, res) => {
  const workspace = await resolveWorkspace(req.userId)

  const sites = await prisma.site.findMany({
    where: { boardId: workspace.id, deletedAt: null },
    orderBy: { order: 'asc' },
    include: siteInclude,
  })

  res.status(200).json({ ...workspace, sites })
})

/**
 * /api/freelance/:boardId/sites
 * Новый сайт — в начало списка
 */
freelanceRouter.post('/:boardId/sites', async (req, res) => {
  const { boardId } = req.params
  const body = CreateSiteSchema.parse(req.body)
  await requireWorkspaceMember(boardId, req.userId)

  const first = await prisma.site.findFirst({
    where: { boardId, deletedAt: null },
    orderBy: { order: 'asc' },
  })

  const site = await prisma.site.create({
    data: { ...body, boardId, order: first ? first.order - 1000 : 1000 },
    include: siteInclude,
  })

  await notifyBoard(req, boardId)
  res.status(201).json(site)
})

/**
 * /api/freelance/:boardId/sites/move
 * Перестановка сайта; индексы — в общем списке неудалённых сайтов
 */
freelanceRouter.patch('/:boardId/sites/move', async (req, res) => {
  const { boardId } = req.params
  const { fromIndex, toIndex } = MoveSiteSchema.parse(req.body)
  await requireWorkspaceMember(boardId, req.userId)

  const sites = await prisma.site.findMany({
    where: { boardId, deletedAt: null },
    orderBy: { order: 'asc' },
    select: { id: true, order: true },
  })

  const reordered = [...sites]
  const [moved] = reordered.splice(fromIndex, 1)
  if (!moved || toIndex < 0 || toIndex > reordered.length) throw new AppError(400, 'Invalid index')
  reordered.splice(toIndex, 0, moved)

  const updateOrder = (id: string, order: number) =>
    prisma.site.update({ where: { id }, data: { order } }).then(() => {})

  const { order, rebalanced } = await rebalanceIfNeeded({ reordered, toIndex, moved, updateFn: updateOrder })
  if (!rebalanced) await updateOrder(moved.id, order)

  await notifyBoard(req, boardId)
  res.status(204).send()
})

/**
 * /api/freelance/sites/:id
 * Изменение полей сайта
 */
freelanceRouter.patch('/sites/:id', async (req, res) => {
  const { id } = req.params
  const body = UpdateSiteSchema.parse(req.body)
  const site = await requireSiteAccess(id, req.userId)

  const updated = await prisma.site.update({ where: { id }, data: body, include: siteInclude })

  await notifyBoard(req, site.boardId)
  res.status(200).json(updated)
})

/**
 * /api/freelance/sites/:id/status
 * Продан (с суммой), отказ или снова в работе
 */
freelanceRouter.patch('/sites/:id/status', async (req, res) => {
  const { id } = req.params
  const body = SiteStatusSchema.parse(req.body)
  const site = await requireSiteAccess(id, req.userId)

  const data = body.status === 'active'
    ? { status: body.status, price: null, closedAt: null }
    : body.status === 'sold'
      ? { status: body.status, price: body.price, closedAt: body.closedAt ?? new Date() }
      : { status: body.status, price: null, closedAt: body.closedAt ?? new Date() }

  const updated = await prisma.site.update({ where: { id }, data, include: siteInclude })

  await notifyBoard(req, site.boardId)
  res.status(200).json(updated)
})

/**
 * /api/freelance/sites/:id
 * Мягкое удаление сайта вместе со встречами и пунктами
 */
freelanceRouter.delete('/sites/:id', async (req, res) => {
  const { id } = req.params
  const site = await requireSiteAccess(id, req.userId)
  const now = new Date()

  await prisma.$transaction([
    prisma.siteEvent.updateMany({ where: { siteId: id, deletedAt: null }, data: { deletedAt: now } }),
    prisma.siteItem.updateMany({ where: { siteId: id, deletedAt: null }, data: { deletedAt: now } }),
    prisma.site.update({ where: { id }, data: { deletedAt: now } }),
  ])

  await notifyBoard(req, site.boardId)
  res.status(204).send()
})

/**
 * /api/freelance/sites/:id/restore
 * Восстановление: возвращается только то, что удалили вместе с сайтом
 */
freelanceRouter.patch('/sites/:id/restore', async (req, res) => {
  const { id } = req.params

  const site = await prisma.site.findFirst({
    where: { id, deletedAt: { not: null }, board: { members: { some: { userId: req.userId } } } },
  })
  if (!site) throw new AppError(404, 'Site not found')

  await prisma.$transaction([
    prisma.siteEvent.updateMany({ where: { siteId: id, deletedAt: site.deletedAt }, data: { deletedAt: null } }),
    prisma.siteItem.updateMany({ where: { siteId: id, deletedAt: site.deletedAt }, data: { deletedAt: null } }),
    prisma.site.update({ where: { id }, data: { deletedAt: null } }),
  ])

  await notifyBoard(req, site.boardId)
  res.status(204).send()
})

/**
 * /api/freelance/sites/:id/events
 * Новая встреча / показ
 */
freelanceRouter.post('/sites/:id/events', async (req, res) => {
  const { id } = req.params
  const body = CreateSiteEventSchema.parse(req.body)
  const site = await requireSiteAccess(id, req.userId)

  const event = await prisma.siteEvent.create({ data: { ...body, siteId: id } })

  await notifyBoard(req, site.boardId)
  res.status(201).json(event)
})

freelanceRouter.patch('/events/:id', async (req, res) => {
  const { id } = req.params
  const body = UpdateSiteEventSchema.parse(req.body)
  const event = await requireSiteEventAccess(id, req.userId)

  const updated = await prisma.siteEvent.update({ where: { id }, data: body })

  await notifyBoard(req, event.site.boardId)
  res.status(200).json(updated)
})

freelanceRouter.delete('/events/:id', async (req, res) => {
  const { id } = req.params
  const event = await requireSiteEventAccess(id, req.userId)

  await prisma.siteEvent.update({ where: { id }, data: { deletedAt: new Date() } })

  await notifyBoard(req, event.site.boardId)
  res.status(204).send()
})

/**
 * /api/freelance/sites/:id/items
 * Новый пункт «уточнить» или правка — в конец списка
 */
freelanceRouter.post('/sites/:id/items', async (req, res) => {
  const { id } = req.params
  const body = CreateSiteItemSchema.parse(req.body)
  const site = await requireSiteAccess(id, req.userId)

  const last = await prisma.siteItem.findFirst({
    where: { siteId: id, deletedAt: null },
    orderBy: { order: 'desc' },
  })

  const item = await prisma.siteItem.create({
    data: { ...body, siteId: id, order: last ? last.order + 1000 : 1000 },
  })

  await notifyBoard(req, site.boardId)
  res.status(201).json(item)
})

freelanceRouter.patch('/items/:id', async (req, res) => {
  const { id } = req.params
  const body = UpdateSiteItemSchema.parse(req.body)
  const item = await requireSiteItemAccess(id, req.userId)

  const updated = await prisma.siteItem.update({ where: { id }, data: body })

  await notifyBoard(req, item.site.boardId)
  res.status(200).json(updated)
})

freelanceRouter.delete('/items/:id', async (req, res) => {
  const { id } = req.params
  const item = await requireSiteItemAccess(id, req.userId)

  await prisma.siteItem.update({ where: { id }, data: { deletedAt: new Date() } })

  await notifyBoard(req, item.site.boardId)
  res.status(204).send()
})
