import {memo} from "react"
import {useSortable} from "@dnd-kit/react/sortable"
import {useTranslation} from "react-i18next"
import clsx from "clsx"
import {nextEvent, SITE_LINK_FIELDS, type Site} from "@/entities/site"
import {formatDateTime, formatMoney} from "@/shared/lib/format.ts"
import checkboxStyles from '@/shared/styles/subtasks.module.sass'
import {LINK_SHORT} from "../../utils/links.ts"
import siteCardStyles from './siteCard.module.sass'


interface SiteCardProps {
  site: Site
  index: number
  group: string
  /** перетаскивание выключено (фильтр или завершённые сайты) */
  locked: boolean
  onOpen: (id: string) => void
  onToggleSold: (site: Site) => void
}

export const SiteCard = memo(function SiteCard({ site, index, group, locked, onOpen, onToggleSold }: SiteCardProps) {
  const { t, i18n } = useTranslation()
  const { ref, isDragging } = useSortable({
    id: site.id,
    index,
    type: 'site',
    accept: ['site'],
    group,
    disabled: locked,
  })

  const event = site.status === 'active' ? nextEvent(site) : null
  const isOverdue = event ? new Date(event.at) < new Date() : false
  const openQuestions = site.items.filter(item => item.kind === 'question' && !item.done).length
  const openEdits = site.items.filter(item => item.kind === 'edit' && !item.done).length
  const links = SITE_LINK_FIELDS.filter(field => site[field])
  const meta = [site.city, site.niche].filter(Boolean).join(' · ')
  const isSold = site.status === 'sold'

  return (
    <article
      ref={ref}
      data-flip-id={`site-${site.id}`}
      data-flip-highlight
      data-status={site.status}
      className={siteCardStyles.container}
      onClick={() => !isDragging && onOpen(site.id)}
      onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) onOpen(site.id) }}
      tabIndex={0}
      aria-label={site.title}
    >
      <div className={siteCardStyles.head}>
        {site.status === 'active' ? (
          <span className={siteCardStyles.stage} data-stage={site.stage}>{t(`freelance.stage.${site.stage}`)}</span>
        ) : isSold ? (
          <span className={clsx(siteCardStyles.stage, siteCardStyles.sold)}>
            {site.price != null ? formatMoney(site.price, i18n.language) : t('freelance.status.sold')}
          </span>
        ) : (
          <span className={clsx(siteCardStyles.stage, siteCardStyles.refused)}>{t('freelance.status.refused')}</span>
        )}

        {site.status !== 'refused' && (
          <button
            className={clsx(checkboxStyles.checkbox, isSold && checkboxStyles.checkboxDone)}
            onClick={e => { e.stopPropagation(); onToggleSold(site) }}
            onPointerDown={e => e.stopPropagation()}
            aria-label={isSold ? t('freelance.card.unsell') : t('freelance.card.sell')}
            title={isSold ? t('freelance.card.unsell') : t('freelance.card.sell')}
          >
            {isSold && (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M1.5 5l2.5 2.5 4.5-4.5" />
              </svg>
            )}
          </button>
        )}
      </div>

      <div className={siteCardStyles.body}>
        <h3 className={siteCardStyles.title}>{site.title}</h3>
        {meta && <p className={siteCardStyles.meta}>{meta}</p>}
      </div>

      {event && (
        <p className={siteCardStyles.event} data-overdue={isOverdue}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2"/>
            <path d="M16 2v4M8 2v4M3 10h18"/>
          </svg>
          <span>{formatDateTime(event.at, i18n.language)}</span>
          {event.title && <span className={siteCardStyles.eventTitle}>· {event.title}</span>}
        </p>
      )}

      {(links.length > 0 || openQuestions > 0 || openEdits > 0) && (
        <div className={siteCardStyles.footer}>
          <div className={siteCardStyles.links}>
            {links.map(field => (
              <a
                key={field}
                className={siteCardStyles.link}
                href={site[field]}
                target="_blank"
                rel="noreferrer noopener"
                title={t(`freelance.links.${field}`)}
                onClick={e => e.stopPropagation()}
                onPointerDown={e => e.stopPropagation()}
              >
                {LINK_SHORT[field]}
              </a>
            ))}
          </div>

          <div className={siteCardStyles.counters}>
            {openQuestions > 0 && (
              <span className={siteCardStyles.counter} title={t('freelance.card.questions', { count: openQuestions })}>
                ?&nbsp;{openQuestions}
              </span>
            )}
            {openEdits > 0 && (
              <span className={siteCardStyles.counter} title={t('freelance.card.edits', { count: openEdits })}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 20h9"/>
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                </svg>
                {openEdits}
              </span>
            )}
          </div>
        </div>
      )}
    </article>
  )
}, (prev, next) =>
  prev.site === next.site &&
  prev.index === next.index &&
  prev.group === next.group &&
  prev.locked === next.locked
)
