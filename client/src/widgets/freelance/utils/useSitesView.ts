import {useCallback, useMemo, useState} from "react"
import {useMatch, useNavigate} from "react-router-dom"
import type {DragEndEvent} from "@dnd-kit/react"
import {boardApi} from "@/entities/board"
import {siteApi, type Site, type SiteStage} from "@/entities/site"
import {dragLock} from "@/shared/lib/dragLock"


export type StageFilter = SiteStage | 'all'

export function useSitesView() {
  const navigate = useNavigate()
  const { data: workspace, isLoading } = siteApi.useWorkspace()
  const boardId = workspace?.id ?? ''
  // Участники и роль — через обычную доску, на которой живёт пространство
  const { data: board } = boardApi.useGetBoard({ id: boardId, select: b => ({ members: b.members ?? [], role: b.role }) })

  const [filter, setFilter] = useState<StageFilter>('all')
  const [query, setQuery] = useState('')
  const [showRefused, setShowRefused] = useState(false)
  const [sellingSite, setSellingSite] = useState<Site | null>(null)
  const [deletedSite, setDeletedSite] = useState<Site | null>(null)
  const [isClosing, setIsClosing] = useState(false)

  const { mutate: createSite } = siteApi.useCreate(site => navigate(`/freelance/site/${site.id}`))
  const { mutate: moveSite } = siteApi.useMove()
  const { mutate: changeStatus } = siteApi.useChangeStatus()
  const { mutate: deleteSite } = siteApi.useDelete()
  const { mutate: restoreSite } = siteApi.useRestore()

  const sites = workspace?.sites ?? []
  const openId = useMatch('/freelance/site/:siteId')?.params.siteId ?? null
  const openSite = sites.find(site => site.id === openId) ?? null

  const normalizedQuery = query.trim().toLowerCase()
  const isFiltered = filter !== 'all' || normalizedQuery !== ''

  const groups = useMemo(() => {
    const matches = (site: Site) => !normalizedQuery ||
      [site.title, site.city, site.niche].some(value => value.toLowerCase().includes(normalizedQuery))

    const visible = sites.filter(matches)
    return {
      active: visible.filter(site => site.status === 'active' && (filter === 'all' || site.stage === filter)),
      sold: visible.filter(site => site.status === 'sold'),
      refused: visible.filter(site => site.status === 'refused'),
    }
  }, [sites, filter, normalizedQuery])

  const stageCounts = useMemo(() => {
    const counts: Partial<Record<StageFilter, number>> = { all: 0 }
    for (const site of sites) {
      if (site.status !== 'active') continue
      counts.all = (counts.all ?? 0) + 1
      counts[site.stage] = (counts[site.stage] ?? 0) + 1
    }
    return counts
  }, [sites])

  function handleCreate(title: string) {
    if (!boardId) return
    createSite({ boardId, title })
  }

  const handleOpen = useCallback((id: string) => {
    setIsClosing(false)
    navigate(`/freelance/site/${id}`)
  }, [navigate])

  function handleClose() {
    if (openSite) setIsClosing(true)
  }

  function handleClosed() {
    setIsClosing(false)
    navigate('/freelance')
  }

  const handleToggleSold = useCallback((site: Site) => {
    if (site.status === 'sold') changeStatus({ id: site.id, change: { status: 'active' } })
    else setSellingSite(site)
  }, [changeStatus])

  function handleConfirmSale(site: Site, price: number, closedAt: string) {
    changeStatus({ id: site.id, change: { status: 'sold', price, closedAt } })
    setSellingSite(null)
  }

  function handleDelete(site: Site) {
    setDeletedSite(site)
    deleteSite({ id: site.id })
    navigate('/freelance')
  }

  function handleRestore() {
    if (!deletedSite) return
    restoreSite({ id: deletedSite.id })
    setDeletedSite(null)
  }

  /**
   * Индексы сортировки — внутри группы «в работе»; сервер ждёт индексы в общем списке
   */
  function handleDragEnd(event: DragEndEvent) {
    dragLock.end()
    if (event.canceled) return

    const source = event.operation.source as any
    const fromGroup = source?.sortable?.initialIndex as number | undefined
    const toGroup = source?.sortable?.index as number | undefined
    if (fromGroup == null || toGroup == null || fromGroup === toGroup) return

    const moved = groups.active[fromGroup]
    const target = groups.active[toGroup]
    if (!moved || !target) return

    moveSite({ boardId, fromIndex: sites.indexOf(moved), toIndex: sites.indexOf(target) })
  }

  return {
    boardId,
    isLoading,
    members: board?.members ?? [],
    role: board?.role ?? workspace?.role ?? 'member',
    groups,
    stageCounts,
    filter,
    setFilter,
    query,
    setQuery,
    isFiltered,
    showRefused,
    toggleRefused: () => setShowRefused(value => !value),
    openSite,
    isClosing,
    sellingSite,
    deletedSite,
    setDeletedSite,
    handleCreate,
    handleOpen,
    handleClose,
    handleClosed,
    handleToggleSold,
    handleSell: setSellingSite,
    handleConfirmSale,
    cancelSale: () => setSellingSite(null),
    handleDelete,
    handleRestore,
    handleDragEnd,
  }
}
