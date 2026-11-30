import {useEffect, useRef} from "react"
import gsap from "gsap"
import {useTranslation} from "react-i18next"
import clsx from "clsx"
import {SITE_STAGES, siteApi, type Site, type SiteEditable} from "@/entities/site"
import {formatDay, formatMoney} from "@/shared/lib/format.ts"
import {DraftField} from "../DraftField/DraftField.tsx"
import {SiteLinks} from "../SiteLinks/SiteLinks.tsx"
import {SiteEvents} from "../SiteEvents/SiteEvents.tsx"
import {SiteChecklist} from "../SiteChecklist/SiteChecklist.tsx"
import sitePanelStyles from './sitePanel.module.sass'


interface SitePanelProps {
  site: Site
  isClosing: boolean
  onClose: () => void
  onClosed: () => void
  onSell: (site: Site) => void
  onDelete: (site: Site) => void
}

/**
 * Боковая панель сайта: все данные заказчика, встречи, вопросы и правки
 */
export function SitePanel({ site, isClosing, onClose, onClosed, onSell, onDelete }: SitePanelProps) {
  const { t, i18n } = useTranslation()
  const panelRef = useRef<HTMLDivElement>(null)
  const { mutate: update } = siteApi.useUpdate()
  const { mutate: changeStatus } = siteApi.useChangeStatus()

  useEffect(() => {
    gsap.fromTo(panelRef.current, { x: '100%' }, { x: 0, duration: 0.3, ease: 'power2.out' })
  }, [])

  useEffect(() => {
    if (!isClosing) return
    gsap.to(panelRef.current, { x: '100%', duration: 0.25, ease: 'power2.in', onComplete: onClosed })
  }, [isClosing])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Escape внутри поля отменяет правку (DraftField), а не закрывает панель
      if (e.key === 'Escape' && !(e.target as HTMLElement).closest('input, textarea')) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const save = (body: SiteEditable) => update({ id: site.id, ...body })

  return (
    <aside
      ref={panelRef}
      className={sitePanelStyles.container}
      data-site-panel
      aria-label={site.title}
    >
      <div className={sitePanelStyles.header}>
        <button className={clsx(sitePanelStyles.headerBtn, sitePanelStyles.delete)} onClick={() => onDelete(site)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.5 6h-17M18.83 8.5l-.46 6.9c-.18 2.65-.27 3.98-1.13 4.79-.87.81-2.2.81-4.86.81h-.77c-2.66 0-3.99 0-4.86-.81-.86-.81-.95-2.14-1.13-4.79l-.46-6.9M9.5 11l.5 5M14.5 11l-.5 5M6.5 6h.1a2 2 0 0 0 1.83-1.32l.14-.4c.08-.25.12-.37.18-.48a1.5 1.5 0 0 1 1.1-.79C9.96 3 10.09 3 10.36 3h3.29c.26 0 .39 0 .51.02a1.5 1.5 0 0 1 1.1.79c.05.1.1.23.18.48l.13.4A2 2 0 0 0 17.4 6h.1"/>
          </svg>
          {t('board.task.delete')}
        </button>

        <div className={sitePanelStyles.status}>
          {site.status === 'active' ? (
            <>
              <button className={clsx(sitePanelStyles.headerBtn, sitePanelStyles.sell)} onClick={() => onSell(site)}>
                {t('freelance.panel.sell')}
              </button>
              <button className={sitePanelStyles.headerBtn} onClick={() => changeStatus({ id: site.id, change: { status: 'refused' } })}>
                {t('freelance.panel.refuse')}
              </button>
            </>
          ) : (
            <>
              <span className={clsx(sitePanelStyles.statusChip, site.status === 'sold' && sitePanelStyles.statusSold)}>
                {site.status === 'sold' && site.price != null
                  ? formatMoney(site.price, i18n.language)
                  : t(`freelance.status.${site.status}`)}
              </span>
              {site.status === 'sold' && (
                <button className={sitePanelStyles.headerBtn} onClick={() => onSell(site)} title={t('freelance.panel.edit-sale')}>
                  {t('freelance.panel.edit-sale')}
                </button>
              )}
              <button className={sitePanelStyles.headerBtn} onClick={() => changeStatus({ id: site.id, change: { status: 'active' } })}>
                {t('freelance.panel.reopen')}
              </button>
            </>
          )}
        </div>

        <button className={sitePanelStyles.headerBtn} onClick={onClose} aria-label={t('modal.close')}>
          <svg width="8" height="8" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
            <path d="M1 1l12 12M13 1L1 13" />
          </svg>
        </button>
      </div>

      <div className={sitePanelStyles.body}>
        <div className={sitePanelStyles.titleBlock}>
          <DraftField
            className={sitePanelStyles.title}
            value={site.title}
            onCommit={title => save({ title })}
            required
            aria-label={t('freelance.panel.title')}
          />
          <div className={sitePanelStyles.metaRow}>
            <DraftField
              className={sitePanelStyles.metaInput}
              value={site.city}
              onCommit={city => save({ city })}
              placeholder={t('freelance.panel.city')}
              aria-label={t('freelance.panel.city')}
            />
            <DraftField
              className={sitePanelStyles.metaInput}
              value={site.niche}
              onCommit={niche => save({ niche })}
              placeholder={t('freelance.panel.niche')}
              aria-label={t('freelance.panel.niche')}
            />
          </div>
        </div>

        {site.status === 'active' && (
          <section className={sitePanelStyles.section}>
            <span className={sitePanelStyles.sectionTitle}>{t('freelance.panel.stage')}</span>
            <div className={sitePanelStyles.stages} role="radiogroup" aria-label={t('freelance.panel.stage')}>
              {SITE_STAGES.map(stage => (
                <button
                  key={stage}
                  role="radio"
                  aria-checked={site.stage === stage}
                  className={clsx(sitePanelStyles.stageBtn, site.stage === stage && sitePanelStyles.stageActive)}
                  onClick={() => save({ stage })}
                >
                  {t(`freelance.stage.${stage}`)}
                </button>
              ))}
            </div>
          </section>
        )}

        <SiteEvents siteId={site.id} events={site.events} />

        <section className={sitePanelStyles.section}>
          <span className={sitePanelStyles.sectionTitle}>{t('freelance.panel.brief')}</span>
          <DraftField
            className={sitePanelStyles.textarea}
            value={site.brief}
            onCommit={brief => save({ brief })}
            placeholder={t('freelance.panel.brief-placeholder')}
            multiline
            aria-label={t('freelance.panel.brief')}
          />
        </section>

        <SiteLinks site={site} onChange={(field, value) => save({ [field]: value })} />

        <SiteChecklist siteId={site.id} kind="question" items={site.items} />
        <SiteChecklist siteId={site.id} kind="edit" items={site.items} showDate />

        <section className={sitePanelStyles.section}>
          <span className={sitePanelStyles.sectionTitle}>{t('freelance.panel.notes')}</span>
          <DraftField
            className={sitePanelStyles.textarea}
            value={site.notes}
            onCommit={notes => save({ notes })}
            placeholder={t('freelance.panel.notes-placeholder')}
            multiline
            aria-label={t('freelance.panel.notes')}
          />
        </section>

        <p className={sitePanelStyles.created}>
          {t('freelance.panel.created', { date: formatDay(site.createdAt, i18n.language) })}
          {site.closedAt && site.status !== 'active' && (
            <> · {t(`freelance.panel.closed-${site.status}`, { date: formatDay(site.closedAt, i18n.language) })}</>
          )}
        </p>
      </div>
    </aside>
  )
}
