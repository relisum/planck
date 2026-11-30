import {useMemo} from "react"
import {useTranslation} from "react-i18next"
import {computeSiteStats, siteApi} from "@/entities/site"
import {formatMoney, formatMonth} from "@/shared/lib/format.ts"
import statsViewStyles from './statsView.module.sass'


export function StatsView() {
  const { t, i18n } = useTranslation()
  const { data: workspace, isLoading } = siteApi.useWorkspace()
  const stats = useMemo(() => computeSiteStats(workspace?.sites ?? []), [workspace])
  const lang = i18n.language
  const money = (value: number) => formatMoney(value, lang)

  if (isLoading) return <main><p className={statsViewStyles.loading}>{t('board.loading')}</p></main>

  const maxEarned = Math.max(...stats.byMonth.map(m => m.earned), 0)
  const outcomes = [
    { key: 'active', label: t('freelance.status.active'), value: stats.active },
    { key: 'sold', label: t('freelance.status.sold'), value: stats.sold },
    { key: 'refused', label: t('freelance.status.refused'), value: stats.refused },
  ]
  const maxOutcome = Math.max(...outcomes.map(o => o.value), 1)

  const tiles = [
    { label: t('freelance.stats.earned'), value: money(stats.earned), hint: t('freelance.stats.sold-count', { count: stats.sold }) },
    { label: t('freelance.stats.average'), value: stats.averageCheck != null ? money(stats.averageCheck) : '—' },
    {
      label: t('freelance.stats.conversion'),
      value: stats.conversion != null ? `${Math.round(stats.conversion * 100)}%` : '—',
      hint: t('freelance.stats.conversion-hint', { sold: stats.sold, decided: stats.sold + stats.refused }),
    },
    {
      label: t('freelance.stats.days'),
      value: stats.averageDaysToSale != null ? t('freelance.stats.days-value', { count: stats.averageDaysToSale }) : '—',
    },
  ]

  return (
    <main className={statsViewStyles.main}>
      <header className={statsViewStyles.header}>
        <h2 className={statsViewStyles.title}>{t('freelance.nav.stats')}</h2>
      </header>

      <div className={statsViewStyles.tiles}>
        {tiles.map(tile => (
          <div key={tile.label} className={statsViewStyles.tile}>
            <span className={statsViewStyles.label}>{tile.label}</span>
            <span className={statsViewStyles.value}>{tile.value}</span>
            {tile.hint && <span className={statsViewStyles.hint}>{tile.hint}</span>}
          </div>
        ))}
      </div>

      <div className={statsViewStyles.row}>
        <section className={statsViewStyles.card}>
          <h3 className={statsViewStyles.label}>{t('freelance.stats.by-month')}</h3>
          {maxEarned === 0 ? (
            <p className={statsViewStyles.empty}>{t('freelance.stats.no-sales')}</p>
          ) : (
            <div className={statsViewStyles.chart}>
              {stats.byMonth.map(month => (
                <div
                  key={month.month}
                  className={statsViewStyles.column}
                  tabIndex={0}
                  aria-label={`${formatMonth(month.month, lang)}: ${money(month.earned)}, ${t('freelance.stats.sold-count', { count: month.sold })}`}
                >
                  <div className={statsViewStyles.track}>
                    {month.earned > 0 && (
                      <div className={statsViewStyles.bar} style={{ height: `${Math.max(month.earned / maxEarned * 100, 2)}%` }} />
                    )}
                    <div className={statsViewStyles.tooltip} aria-hidden="true">
                      <strong>{money(month.earned)}</strong>
                      <span>{t('freelance.stats.sold-count', { count: month.sold })}</span>
                    </div>
                  </div>
                  <span className={statsViewStyles.month} aria-hidden="true">{formatMonth(month.month, lang)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={statsViewStyles.card}>
          <h3 className={statsViewStyles.label}>{t('freelance.stats.outcomes')}</h3>
          <ul className={statsViewStyles.outcomes}>
            {outcomes.map(outcome => (
              <li key={outcome.key} className={statsViewStyles.outcome} data-key={outcome.key}>
                <span className={statsViewStyles.outcomeLabel}>{outcome.label}</span>
                <span className={statsViewStyles.outcomeTrack}>
                  {outcome.value > 0 && <span className={statsViewStyles.outcomeBar} style={{ width: `${outcome.value / maxOutcome * 100}%` }} />}
                </span>
                <span className={statsViewStyles.outcomeValue}>{outcome.value}</span>
              </li>
            ))}
          </ul>
          <p className={statsViewStyles.hint}>{t('freelance.stats.total', { count: stats.total })}</p>
        </section>
      </div>
    </main>
  )
}
