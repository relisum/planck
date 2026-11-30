import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { registerUser, startServer, stopServer } from './helpers'

beforeAll(startServer)
afterAll(stopServer)

async function setupWorkspace() {
  const owner = await registerUser('owner')
  const workspace = (await owner.client.get('/freelance')).body as { id: string; role: string; sites: unknown[] }
  return { owner, workspace }
}

describe('пространство /freelance', () => {
  it('создаётся при первом заходе и не попадает в список досок', async () => {
    const { owner, workspace } = await setupWorkspace()

    expect(workspace.role).toBe('owner')
    expect(workspace.sites).toEqual([])

    const again = (await owner.client.get('/freelance')).body
    expect(again.id).toBe(workspace.id)

    const boards = (await owner.client.get('/boards')).body as { id: string }[]
    expect(boards.map(b => b.id)).not.toContain(workspace.id)
  })

  it('приглашённый видит пространство владельца, а не своё пустое', async () => {
    const { owner, workspace } = await setupWorkspace()
    const partner = await registerUser('partner')
    await partner.client.get('/freelance')

    await owner.client.post(`/freelance/${workspace.id}/sites`, { title: 'ANGEL' })
    const invite = await owner.client.post(`/boards/${workspace.id}/members`, { username: partner.user.username })
    expect(invite.status).toBe(201)

    const seen = (await partner.client.get('/freelance')).body
    expect(seen.id).toBe(workspace.id)
    expect(seen.role).toBe('member')
    expect(seen.sites).toEqual([expect.objectContaining({ title: 'ANGEL' })])
  })
})

describe('сайты', () => {
  it('создание, правка, продажа и возврат в работу', async () => {
    const { owner: { client }, workspace } = await setupWorkspace()

    const site = (await client.post(`/freelance/${workspace.id}/sites`, { title: 'Smile Magic', city: 'Тула' })).body
    expect(site).toMatchObject({ title: 'Smile Magic', city: 'Тула', stage: 'collect', status: 'active', events: [], items: [] })

    const edited = await client.patch(`/freelance/sites/${site.id}`, { stage: 'show', prodUrl: 'https://smile-magic.neumangroup.ru' })
    expect(edited.body).toMatchObject({ stage: 'show', prodUrl: 'https://smile-magic.neumangroup.ru' })

    expect((await client.patch(`/freelance/sites/${site.id}`, { stage: 'unknown' })).status).toBe(400)
    expect((await client.patch(`/freelance/sites/${site.id}/status`, { status: 'sold' })).status).toBe(400)

    const sold = (await client.patch(`/freelance/sites/${site.id}/status`, { status: 'sold', price: 25000 })).body
    expect(sold).toMatchObject({ status: 'sold', price: 25000 })
    expect(sold.closedAt).not.toBeNull()

    const active = (await client.patch(`/freelance/sites/${site.id}/status`, { status: 'active' })).body
    expect(active).toMatchObject({ status: 'active', price: null, closedAt: null })
  })

  it('новый сайт встаёт первым, перестановка сохраняет порядок', async () => {
    const { owner: { client }, workspace } = await setupWorkspace()
    for (const title of ['A', 'B', 'C']) await client.post(`/freelance/${workspace.id}/sites`, { title })

    const titles = async () => ((await client.get('/freelance')).body.sites as { title: string }[]).map(s => s.title)
    expect(await titles()).toEqual(['C', 'B', 'A'])

    expect((await client.patch(`/freelance/${workspace.id}/sites/move`, { fromIndex: 0, toIndex: 2 })).status).toBe(204)
    expect(await titles()).toEqual(['B', 'A', 'C'])
  })

  it('удаление и восстановление вместе со встречами и пунктами', async () => {
    const { owner: { client }, workspace } = await setupWorkspace()
    const site = (await client.post(`/freelance/${workspace.id}/sites`, { title: 'Muar' })).body

    const event = (await client.post(`/freelance/sites/${site.id}/events`, { at: '2026-12-01T08:00:00.000Z', title: 'Показ' })).body
    await client.post(`/freelance/sites/${site.id}/items`, { kind: 'question', content: 'Часы работы' })
    await client.post(`/freelance/sites/${site.id}/items`, { kind: 'edit', content: 'Шапка светлее' })
    await client.patch(`/freelance/events/${event.id}`, { done: true })

    expect((await client.delete(`/freelance/sites/${site.id}`)).status).toBe(204)
    expect((await client.get('/freelance')).body.sites).toEqual([])

    expect((await client.patch(`/freelance/sites/${site.id}/restore`)).status).toBe(204)
    const [restored] = (await client.get('/freelance')).body.sites
    expect(restored.events).toEqual([expect.objectContaining({ title: 'Показ', done: true })])
    expect(restored.items.map((i: { content: string }) => i.content)).toEqual(['Часы работы', 'Шапка светлее'])
  })
})

describe('доступ к чужому пространству', () => {
  it('все операции возвращают 404', async () => {
    const { owner, workspace } = await setupWorkspace()
    const { client } = await registerUser('stranger')

    const site = (await owner.client.post(`/freelance/${workspace.id}/sites`, { title: 'secret' })).body
    const event = (await owner.client.post(`/freelance/sites/${site.id}/events`, { at: '2026-12-01T08:00:00.000Z' })).body
    const item = (await owner.client.post(`/freelance/sites/${site.id}/items`, { kind: 'edit', content: 'x' })).body

    const attempts = [
      client.post(`/freelance/${workspace.id}/sites`, { title: 'spam' }),
      client.patch(`/freelance/${workspace.id}/sites/move`, { fromIndex: 0, toIndex: 0 }),
      client.patch(`/freelance/sites/${site.id}`, { title: 'hacked' }),
      client.patch(`/freelance/sites/${site.id}/status`, { status: 'refused' }),
      client.delete(`/freelance/sites/${site.id}`),
      client.patch(`/freelance/sites/${site.id}/restore`),
      client.post(`/freelance/sites/${site.id}/events`, { at: '2026-12-01T08:00:00.000Z' }),
      client.patch(`/freelance/events/${event.id}`, { done: true }),
      client.delete(`/freelance/events/${event.id}`),
      client.post(`/freelance/sites/${site.id}/items`, { kind: 'edit', content: 'spam' }),
      client.patch(`/freelance/items/${item.id}`, { done: true }),
      client.delete(`/freelance/items/${item.id}`),
    ]

    const statuses = (await Promise.all(attempts)).map(r => r.status)
    expect(statuses).toEqual(attempts.map(() => 404))

    const [untouched] = (await owner.client.get('/freelance')).body.sites
    expect(untouched).toMatchObject({ title: 'secret', status: 'active' })
    expect(untouched.events[0].done).toBe(false)
    expect(untouched.items[0].done).toBe(false)
  })
})
