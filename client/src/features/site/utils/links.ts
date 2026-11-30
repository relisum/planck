import type {SiteLinkField} from "@/entities/site"

/** Короткие подписи ссылок на карточке */
export const LINK_SHORT: Record<SiteLinkField, string> = {
  yandexUrl: 'Я',
  gisUrl: '2ГИС',
  oldUrl: 'old',
  draftUrl: 'draft',
  prodUrl: 'www',
}

/**
 * Приводит введённый адрес к ссылке: «site.ru» → «https://site.ru»
 */
export function normalizeUrl(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}
