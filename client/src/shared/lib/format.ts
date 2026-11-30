const locale = (lang: string) => lang.startsWith('ru') ? 'ru-RU' : 'en-GB'

/** 25 000 ₽ */
export function formatMoney(value: number, lang: string) {
  return new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value)
}

/** вт, 2 дек., 11:00 */
export function formatDateTime(date: string | Date, lang: string) {
  return new Date(date).toLocaleString(locale(lang), {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

/** 2 дек. 2026 */
export function formatDay(date: string | Date, lang: string) {
  return new Date(date).toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' })
}

/** дек. 26 — подпись месяца в графиках */
export function formatMonth(month: string, lang: string) {
  const [year, m] = month.split('-').map(Number)
  return new Date(year, m - 1, 1).toLocaleDateString(locale(lang), { month: 'short' })
}

/** Значение для <input type="datetime-local"> в локальном времени */
export function toDateTimeInput(date: string | Date) {
  const d = new Date(date)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Значение для <input type="date"> в локальном времени */
export function toDateInput(date: string | Date) {
  return toDateTimeInput(date).slice(0, 10)
}
