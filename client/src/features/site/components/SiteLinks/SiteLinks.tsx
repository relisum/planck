import {useTranslation} from "react-i18next"
import {SITE_LINK_FIELDS, type Site, type SiteLinkField} from "@/entities/site"
import {normalizeUrl} from "../../utils/links.ts"
import {DraftField} from "../DraftField/DraftField.tsx"
import panelStyles from '../SitePanel/sitePanel.module.sass'


interface SiteLinksProps {
  site: Site
  onChange: (field: SiteLinkField, value: string) => void
}

/**
 * Ссылки сайта: Яндекс Карты, 2ГИС, старый сайт, черновик и прод
 */
export function SiteLinks({ site, onChange }: SiteLinksProps) {
  const { t } = useTranslation()

  return (
    <section className={panelStyles.section}>
      <div className={panelStyles.sectionHeader}>
        <span className={panelStyles.sectionTitle}>{t('freelance.panel.links')}</span>
      </div>

      <div className={panelStyles.links}>
        {SITE_LINK_FIELDS.map(field => (
          <div key={field} className={panelStyles.linkRow}>
            <span className={panelStyles.linkLabel}>{t(`freelance.links.${field}`)}</span>
            <DraftField
              className={panelStyles.linkInput}
              value={site[field]}
              onCommit={value => onChange(field, value)}
              normalize={normalizeUrl}
              placeholder="https://"
              type="url"
              aria-label={t(`freelance.links.${field}`)}
            />
            {site[field] ? (
              <a
                className={panelStyles.linkOpen}
                href={site[field]}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={t('freelance.panel.open-link')}
                title={t('freelance.panel.open-link')}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                </svg>
              </a>
            ) : <span className={panelStyles.linkOpen} aria-hidden="true" />}
          </div>
        ))}
      </div>
    </section>
  )
}
