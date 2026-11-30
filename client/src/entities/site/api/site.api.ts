import {api, queryClient} from '@/shared/api/apiClient'
import {useMutation, useQuery} from 'react-query'
import type {
  FreelanceWorkspace,
  Site,
  SiteEditable,
  SiteEvent,
  SiteItem,
  SiteItemKind,
  SiteStatusChange,
} from '../model/site.types'

export const FREELANCE_KEY = 'freelance'

type Context = { snapshot?: FreelanceWorkspace }

/**
 * Оптимистичное изменение кэша пространства: снимок для отката + новое состояние
 */
function patchCache(update: (workspace: FreelanceWorkspace) => FreelanceWorkspace): Context {
  const snapshot = queryClient.getQueryData<FreelanceWorkspace>(FREELANCE_KEY)
  if (snapshot) queryClient.setQueryData(FREELANCE_KEY, update(snapshot))
  return { snapshot }
}

function rollback(_: unknown, __: unknown, context?: Context) {
  if (context?.snapshot) queryClient.setQueryData(FREELANCE_KEY, context.snapshot)
}

function mapSite(workspace: FreelanceWorkspace, siteId: string, fn: (site: Site) => Site): FreelanceWorkspace {
  return { ...workspace, sites: workspace.sites.map(site => site.id === siteId ? fn(site) : site) }
}

function mapAllSites(workspace: FreelanceWorkspace, fn: (site: Site) => Site): FreelanceWorkspace {
  return { ...workspace, sites: workspace.sites.map(fn) }
}

/** Заменяет сайт ответом сервера */
function replaceSite(site: Site) {
  queryClient.setQueryData<FreelanceWorkspace>(FREELANCE_KEY, old =>
    old ? mapSite(old, site.id, () => site) : old!
  )
}

const tempId = () => `temp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

export const siteApi = {
  useWorkspace: <T = FreelanceWorkspace>(select?: (workspace: FreelanceWorkspace) => T) => useQuery(
    FREELANCE_KEY,
    () => api<FreelanceWorkspace>('/freelance'),
    { staleTime: 30_000, select }
  ),

  useCreate: (onSuccess?: (site: Site) => void) => useMutation(
    ({ boardId, title }: { boardId: string; title: string }) =>
      api<Site>(`/freelance/${boardId}/sites`, { method: 'POST', body: { title } }),
    {
      onSuccess: (site) => {
        queryClient.setQueryData<FreelanceWorkspace>(FREELANCE_KEY, old =>
          old ? { ...old, sites: [site, ...old.sites] } : old!
        )
        onSuccess?.(site)
      },
    }
  ),

  useUpdate: () => useMutation(
    ({ id, ...body }: SiteEditable & { id: string }) =>
      api<Site>(`/freelance/sites/${id}`, { method: 'PATCH', body }),
    {
      onMutate: ({ id, ...body }) => patchCache(w => mapSite(w, id, site => ({ ...site, ...body }))),
      onSuccess: replaceSite,
      onError: rollback,
    }
  ),

  useChangeStatus: () => useMutation(
    ({ id, change }: { id: string; change: SiteStatusChange }) =>
      api<Site>(`/freelance/sites/${id}/status`, { method: 'PATCH', body: change }),
    {
      onMutate: ({ id, change }) => patchCache(w => mapSite(w, id, site => ({
        ...site,
        status: change.status,
        price: change.status === 'sold' ? change.price : null,
        closedAt: change.status === 'active' ? null : (change.closedAt ?? new Date().toISOString()),
      }))),
      onSuccess: replaceSite,
      onError: rollback,
    }
  ),

  useMove: () => useMutation(
    ({ boardId, fromIndex, toIndex }: { boardId: string; fromIndex: number; toIndex: number }) =>
      api(`/freelance/${boardId}/sites/move`, { method: 'PATCH', body: { fromIndex, toIndex } }),
    {
      onMutate: ({ fromIndex, toIndex }) => patchCache(w => {
        const sites = [...w.sites]
        const [moved] = sites.splice(fromIndex, 1)
        sites.splice(toIndex, 0, moved)
        return { ...w, sites }
      }),
      onError: rollback,
    }
  ),

  useDelete: () => useMutation(
    ({ id }: { id: string }) => api(`/freelance/sites/${id}`, { method: 'DELETE' }),
    {
      onMutate: ({ id }) => patchCache(w => ({ ...w, sites: w.sites.filter(site => site.id !== id) })),
      onError: rollback,
    }
  ),

  useRestore: () => useMutation(
    ({ id }: { id: string }) => api(`/freelance/sites/${id}/restore`, { method: 'PATCH' }),
    {
      onSuccess: () => queryClient.invalidateQueries(FREELANCE_KEY),
    }
  ),

  useAddEvent: () => useMutation(
    ({ siteId, at, title }: { siteId: string; at: string; title: string }) =>
      api<SiteEvent>(`/freelance/sites/${siteId}/events`, { method: 'POST', body: { at, title } }),
    {
      onMutate: ({ siteId, at, title }) => patchCache(w => mapSite(w, siteId, site => ({
        ...site,
        events: sortEvents([...site.events, { id: tempId(), siteId, at, title, done: false, createdAt: new Date().toISOString() }]),
      }))),
      onSuccess: () => queryClient.invalidateQueries(FREELANCE_KEY),
      onError: rollback,
    }
  ),

  useUpdateEvent: () => useMutation(
    ({ id, ...body }: { id: string; at?: string; title?: string; done?: boolean }) =>
      api<SiteEvent>(`/freelance/events/${id}`, { method: 'PATCH', body }),
    {
      onMutate: ({ id, ...body }) => patchCache(w => mapAllSites(w, site => ({
        ...site,
        events: sortEvents(site.events.map(event => event.id === id ? { ...event, ...body } : event)),
      }))),
      onError: rollback,
    }
  ),

  useDeleteEvent: () => useMutation(
    ({ id }: { id: string }) => api(`/freelance/events/${id}`, { method: 'DELETE' }),
    {
      onMutate: ({ id }) => patchCache(w => mapAllSites(w, site => ({
        ...site,
        events: site.events.filter(event => event.id !== id),
      }))),
      onError: rollback,
    }
  ),

  useAddItem: () => useMutation(
    ({ siteId, kind, content }: { siteId: string; kind: SiteItemKind; content: string }) =>
      api<SiteItem>(`/freelance/sites/${siteId}/items`, { method: 'POST', body: { kind, content } }),
    {
      onMutate: ({ siteId, kind, content }) => patchCache(w => mapSite(w, siteId, site => ({
        ...site,
        items: [...site.items, {
          id: tempId(), siteId, kind, content, done: false,
          order: (site.items.at(-1)?.order ?? 0) + 1000,
          createdAt: new Date().toISOString(),
        }],
      }))),
      onSuccess: () => queryClient.invalidateQueries(FREELANCE_KEY),
      onError: rollback,
    }
  ),

  useUpdateItem: () => useMutation(
    ({ id, ...body }: { id: string; content?: string; done?: boolean }) =>
      api<SiteItem>(`/freelance/items/${id}`, { method: 'PATCH', body }),
    {
      onMutate: ({ id, ...body }) => patchCache(w => mapAllSites(w, site => ({
        ...site,
        items: site.items.map(item => item.id === id ? { ...item, ...body } : item),
      }))),
      onError: rollback,
    }
  ),

  useDeleteItem: () => useMutation(
    ({ id }: { id: string }) => api(`/freelance/items/${id}`, { method: 'DELETE' }),
    {
      onMutate: ({ id }) => patchCache(w => mapAllSites(w, site => ({
        ...site,
        items: site.items.filter(item => item.id !== id),
      }))),
      onError: rollback,
    }
  ),
}

function sortEvents(events: SiteEvent[]) {
  return [...events].sort((a, b) => a.at.localeCompare(b.at))
}
