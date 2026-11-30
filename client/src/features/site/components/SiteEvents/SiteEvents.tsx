import {useState, type FormEvent} from "react"
import {useTranslation} from "react-i18next"
import clsx from "clsx"
import {siteApi, type SiteEvent} from "@/entities/site"
import {toDateTimeInput} from "@/shared/lib/format.ts"
import checkboxStyles from '@/shared/styles/subtasks.module.sass'
import {DraftField} from "../DraftField/DraftField.tsx"
import panelStyles from '../SitePanel/sitePanel.module.sass'


interface SiteEventsProps {
  siteId: string
  events: SiteEvent[]
}

/** Завтра в 11:00 — частое время показа, хорошее значение по умолчанию */
function defaultDate() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(11, 0, 0, 0)
  return toDateTimeInput(date)
}

/**
 * Встречи и показы по сайту
 */
export function SiteEvents({ siteId, events }: SiteEventsProps) {
  const { t } = useTranslation()
  const [at, setAt] = useState(defaultDate)
  const [title, setTitle] = useState('')
  const { mutate: addEvent } = siteApi.useAddEvent()
  const { mutate: updateEvent } = siteApi.useUpdateEvent()
  const { mutate: deleteEvent } = siteApi.useDeleteEvent()
  const now = new Date()

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!at) return
    addEvent({ siteId, at: new Date(at).toISOString(), title: title.trim() || t('freelance.panel.event-default') })
    setTitle('')
    setAt(defaultDate())
  }

  return (
    <section className={panelStyles.section}>
      <div className={panelStyles.sectionHeader}>
        <span className={panelStyles.sectionTitle}>{t('freelance.panel.events')}</span>
      </div>

      <ul className={panelStyles.list}>
        {events.map(event => {
          const isTemp = event.id.startsWith('temp-')
          const isOverdue = !event.done && new Date(event.at) < now

          return (
            <li key={event.id} className={panelStyles.row} data-overdue={isOverdue}>
              <button
                className={clsx(checkboxStyles.checkbox, event.done && checkboxStyles.checkboxDone)}
                onClick={() => updateEvent({ id: event.id, done: !event.done })}
                aria-label={event.done ? t('board.subtasks.cancel') : t('board.subtasks.complete')}
                disabled={isTemp}
              >
                {event.done && (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1.5 5l2.5 2.5 4.5-4.5" />
                  </svg>
                )}
              </button>
              <input
                className={clsx(panelStyles.dateInput, event.done && panelStyles.rowDone)}
                type="datetime-local"
                value={toDateTimeInput(event.at)}
                onChange={e => e.target.value && updateEvent({ id: event.id, at: new Date(e.target.value).toISOString() })}
                disabled={isTemp}
                aria-label={t('freelance.panel.event-date')}
              />
              <DraftField
                className={clsx(panelStyles.rowInput, event.done && panelStyles.rowDone)}
                value={event.title}
                onCommit={value => updateEvent({ id: event.id, title: value })}
                placeholder={t('freelance.panel.event-default')}
                aria-label={t('freelance.panel.event-title')}
              />
              <button
                className={panelStyles.rowDelete}
                onClick={() => deleteEvent({ id: event.id })}
                aria-label={t('freelance.panel.delete-item')}
                disabled={isTemp}
              >
                <svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M1 1l10 10M11 1L1 11" /></svg>
              </button>
            </li>
          )
        })}
      </ul>

      <form className={panelStyles.addRow} onSubmit={handleAdd}>
        <input
          className={panelStyles.dateInput}
          type="datetime-local"
          value={at}
          onChange={e => setAt(e.target.value)}
          aria-label={t('freelance.panel.event-date')}
        />
        <input
          className={panelStyles.addInput}
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder={t('freelance.panel.event-placeholder')}
          autoComplete="off"
        />
        <button className={panelStyles.addBtn} type="submit" disabled={!at}>{t('sidebar.add')}</button>
      </form>
    </section>
  )
}
