import {NavLink} from "react-router-dom"
import {useTranslation} from "react-i18next"
import clsx from "clsx"
import sectionTabsStyles from './sectionTabs.module.sass'


const SECTIONS = [
  { to: '/dashboard', key: 'sections.boards' },
  { to: '/freelance', key: 'sections.freelance' },
] as const

/**
 * Переключатель разделов: трекер задач и учёт сайтов
 */
export function SectionTabs() {
  const { t } = useTranslation()

  return (
    <nav className={sectionTabsStyles.container} aria-label={t('sections.label')}>
      {SECTIONS.map(section => (
        <NavLink
          key={section.to}
          to={section.to}
          className={({ isActive }) => clsx(sectionTabsStyles.tab, isActive && sectionTabsStyles.active)}
        >
          {t(section.key)}
        </NavLink>
      ))}
    </nav>
  )
}
