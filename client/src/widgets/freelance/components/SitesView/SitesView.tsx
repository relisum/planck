import {useRef, useState, type FormEvent} from "react"
import type * as React from "react"
import {DragDropProvider} from "@dnd-kit/react"
import {useTranslation} from "react-i18next"
import clsx from "clsx"
import {SITE_STAGES, type Site} from "@/entities/site"
import {SiteCard, SitePanel, SoldModal} from "@/features/site"
import {BoardMembers} from "@/features/board-members"
import {Recover} from "@/shared/components/recover/components/Recover.tsx"
import {dragLock} from "@/shared/lib/dragLock"
import {useRemoteFlip} from "@/shared/lib/useRemoteFlip.ts"
import {useSitesView} from "../../utils/useSitesView.ts"
import sitesViewStyles from './sitesView.module.sass'


export function SitesView() {
  const { t } = useTranslation()
  const view = useSitesView()
  const contentRef = useRef<HTMLDivElement>(null)
  const [newTitle, setNewTitle] = useState('')
  useRemoteFlip(contentRef)

  if (view.isLoading) return <main><p className={sitesViewStyles.loading}>{t('board.loading')}</p></main>

  const { active, sold, refused } = view.groups
  const isEmpty = active.length + sold.length + refused.length === 0

  function handleCreate(e: FormEvent) {
    e.preventDefault()
    const title = newTitle.trim()
    if (!title) return
    view.handleCreate(title)
    setNewTitle('')
  }

  function handleMainClick(e: React.MouseEvent) {
    if (!view.openSite) return
    const target = e.target as Element
    if (target.closest('[data-site-panel], [data-flip-id]')) return
    view.handleClose()
  }

  const renderCards = (sites: Site[], group: string, locked: boolean) => sites.map((site, index) => (
    <SiteCard
      key={site.id}
      site={site}
      index={index}
      group={group}
      locked={locked}
      onOpen={view.handleOpen}
      onToggleSold={view.handleToggleSold}
    />
  ))

  return (
    <>
      <main className={sitesViewStyles.main} onClick={handleMainClick}>
        <header className={sitesViewStyles.header}>
          <div className={sitesViewStyles.heading}>
            <h2 className={sitesViewStyles.title}>{t('freelance.nav.sites')}</h2>
            {view.boardId && <BoardMembers boardId={view.boardId} members={view.members} role={view.role} />}
          </div>

          <div className={sitesViewStyles.toolbar}>
            <div className={sitesViewStyles.filters} role="tablist" aria-label={t('freelance.panel.stage')}>
              {(['all', ...SITE_STAGES] as const).map(stage => (
                <button
                  key={stage}
                  role="tab"
                  aria-selected={view.filter === stage}
                  className={clsx(sitesViewStyles.filter, view.filter === stage && sitesViewStyles.filterActive)}
                  onClick={() => view.setFilter(stage)}
                >
                  {stage === 'all' ? t('freelance.filter.all') : t(`freelance.stage.${stage}`)}
                  <span className={sitesViewStyles.filterCount}>{view.stageCounts[stage] ?? 0}</span>
                </button>
              ))}
            </div>

            <input
              className={sitesViewStyles.search}
              type="search"
              value={view.query}
              onChange={e => view.setQuery(e.target.value)}
              placeholder={t('freelance.filter.search')}
              aria-label={t('freelance.filter.search')}
            />
          </div>
        </header>

        <div className={sitesViewStyles.content} ref={contentRef}>
          <DragDropProvider onDragStart={dragLock.begin} onDragEnd={view.handleDragEnd}>
            <section className={sitesViewStyles.section}>
              <div className={sitesViewStyles.grid}>
                <form className={sitesViewStyles.create} onSubmit={handleCreate}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                    <path d="M6 1v10M1 6h10"/>
                  </svg>
                  <input
                    className={sitesViewStyles.createInput}
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    placeholder={t('freelance.create.placeholder')}
                    aria-label={t('freelance.create.label')}
                    autoComplete="off"
                  />
                </form>
                {renderCards(active, 'active', view.isFiltered)}
              </div>

              {isEmpty && !view.isFiltered && <p className={sitesViewStyles.empty}>{t('freelance.empty')}</p>}
              {active.length === 0 && view.isFiltered && <p className={sitesViewStyles.empty}>{t('freelance.filter.nothing')}</p>}
            </section>

            {sold.length > 0 && (
              <section className={sitesViewStyles.section}>
                <h3 className={sitesViewStyles.sectionTitle}>
                  {t('freelance.groups.sold')}
                  <span className={sitesViewStyles.sectionCount}>{sold.length}</span>
                </h3>
                <div className={sitesViewStyles.grid}>{renderCards(sold, 'sold', true)}</div>
              </section>
            )}

            {refused.length > 0 && (
              <section className={sitesViewStyles.section}>
                <button className={sitesViewStyles.sectionToggle} onClick={view.toggleRefused} aria-expanded={view.showRefused}>
                  <svg className={clsx(sitesViewStyles.chevron, view.showRefused && sitesViewStyles.chevronOpen)} width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 2l4 4-4 4"/>
                  </svg>
                  {t('freelance.groups.refused')}
                  <span className={sitesViewStyles.sectionCount}>{refused.length}</span>
                </button>
                {view.showRefused && <div className={sitesViewStyles.grid}>{renderCards(refused, 'refused', true)}</div>}
              </section>
            )}
          </DragDropProvider>
        </div>

        {view.openSite && (
          <SitePanel
            key={view.openSite.id}
            site={view.openSite}
            isClosing={view.isClosing}
            onClose={view.handleClose}
            onClosed={view.handleClosed}
            onSell={view.handleSell}
            onDelete={view.handleDelete}
          />
        )}

        {view.deletedSite && (
          <Recover
            recoverKey={view.deletedSite.id}
            onRecover={view.handleRestore}
            onExpire={() => view.setDeletedSite(null)}
            position="center"
          />
        )}
      </main>

      <SoldModal site={view.sellingSite} onClose={view.cancelSale} onConfirm={view.handleConfirmSale} />
    </>
  )
}
