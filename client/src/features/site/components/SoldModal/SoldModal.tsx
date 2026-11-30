import {useState, type FormEvent} from "react"
import {useTranslation} from "react-i18next"
import type {Site} from "@/entities/site"
import {Modal} from "@/shared/components/modal/Modal.tsx"
import {toDateInput} from "@/shared/lib/format.ts"
import soldModalStyles from './soldModal.module.sass'


interface SoldModalProps {
  site: Site | null
  onClose: () => void
  onConfirm: (site: Site, price: number, closedAt: string) => void
}

/**
 * Отметка «сайт продан»: сколько получили и когда
 */
export function SoldModal({ site, onClose, onConfirm }: SoldModalProps) {
  const { t } = useTranslation()
  const [price, setPrice] = useState('')
  const [date, setDate] = useState(() => toDateInput(new Date()))
  const [openedFor, setOpenedFor] = useState<string | null>(null)

  // Новая продажа — сбрасываем поля
  if (site && site.id !== openedFor) {
    setOpenedFor(site.id)
    setPrice(site.price ? String(site.price) : '')
    setDate(toDateInput(new Date()))
  }

  const amount = Number(price.replace(/\s/g, ''))
  const isValid = price.trim() !== '' && Number.isInteger(amount) && amount >= 0

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!site || !isValid) return
    // полдень — чтобы дата не съехала из-за часового пояса
    onConfirm(site, amount, new Date(`${date}T12:00:00`).toISOString())
  }

  return (
    <Modal isOpen={!!site} title={t('freelance.sold.title', { title: site?.title ?? '' })} onClose={onClose}>
      <form className={soldModalStyles.form} onSubmit={handleSubmit}>
        <label className={soldModalStyles.field}>
          <span className={soldModalStyles.label}>{t('freelance.sold.price')}</span>
          <div className={soldModalStyles.money}>
            <input
              className={soldModalStyles.input}
              value={price}
              onChange={e => setPrice(e.target.value.replace(/[^\d\s]/g, ''))}
              inputMode="numeric"
              placeholder="25 000"
              autoComplete="off"
            />
            <span className={soldModalStyles.currency}>₽</span>
          </div>
        </label>

        <label className={soldModalStyles.field}>
          <span className={soldModalStyles.label}>{t('freelance.sold.date')}</span>
          <input
            className={soldModalStyles.input}
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            required
          />
        </label>

        <p className={soldModalStyles.hint}>{t('freelance.sold.hint')}</p>

        <button className={soldModalStyles.submit} type="submit" disabled={!isValid}>
          {t('freelance.sold.confirm')}
        </button>
      </form>
    </Modal>
  )
}
