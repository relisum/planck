import {useState, type FormEvent} from "react"
import {useTranslation} from "react-i18next"
import clsx from "clsx"
import {siteApi, type SiteItem, type SiteItemKind} from "@/entities/site"
import {formatDay} from "@/shared/lib/format.ts"
import checkboxStyles from '@/shared/styles/subtasks.module.sass'
import {DraftField} from "../DraftField/DraftField.tsx"
import panelStyles from '../SitePanel/sitePanel.module.sass'


interface SiteChecklistProps {
  siteId: string
  kind: SiteItemKind
  items: SiteItem[]
  /** показывать дату добавления (для правок) */
  showDate?: boolean
}

/**
 * Чек-лист сайта: «уточнить у заказчика» или правки
 */
export function SiteChecklist({ siteId, kind, items, showDate }: SiteChecklistProps) {
  const { t, i18n } = useTranslation()
  const [draft, setDraft] = useState('')
  const { mutate: addItem } = siteApi.useAddItem()
  const { mutate: updateItem } = siteApi.useUpdateItem()
  const { mutate: deleteItem } = siteApi.useDeleteItem()

  const list = items.filter(item => item.kind === kind)
  const open = list.filter(item => !item.done).length

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    const content = draft.trim()
    if (!content) return
    addItem({ siteId, kind, content })
    setDraft('')
  }

  return (
    <section className={panelStyles.section}>
      <div className={panelStyles.sectionHeader}>
        <span className={panelStyles.sectionTitle}>{t(`freelance.panel.${kind}s`)}</span>
        {list.length > 0 && <span className={panelStyles.sectionCount}>{open}/{list.length}</span>}
      </div>

      <ul className={panelStyles.list}>
        {list.map(item => (
          <li key={item.id} className={panelStyles.row}>
            <button
              className={clsx(checkboxStyles.checkbox, item.done && checkboxStyles.checkboxDone)}
              onClick={() => updateItem({ id: item.id, done: !item.done })}
              aria-label={item.done ? t('board.subtasks.cancel') : t('board.subtasks.complete')}
              disabled={item.id.startsWith('temp-')}
            >
              {item.done && (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1.5 5l2.5 2.5 4.5-4.5" />
                </svg>
              )}
            </button>
            <DraftField
              className={clsx(panelStyles.rowInput, item.done && panelStyles.rowDone)}
              value={item.content}
              onCommit={content => updateItem({ id: item.id, content })}
              required
              aria-label={t(`freelance.panel.${kind}s`)}
            />
            {showDate && <span className={panelStyles.rowDate}>{formatDay(item.createdAt, i18n.language)}</span>}
            <button
              className={panelStyles.rowDelete}
              onClick={() => deleteItem({ id: item.id })}
              aria-label={t('freelance.panel.delete-item')}
              disabled={item.id.startsWith('temp-')}
            >
              <svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M1 1l10 10M11 1L1 11" /></svg>
            </button>
          </li>
        ))}
      </ul>

      <form className={panelStyles.addRow} onSubmit={handleAdd}>
        <input
          className={panelStyles.addInput}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={t(`freelance.panel.${kind}-placeholder`)}
          autoComplete="off"
        />
      </form>
    </section>
  )
}
