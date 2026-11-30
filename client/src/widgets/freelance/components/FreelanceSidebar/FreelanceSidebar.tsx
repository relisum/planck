import {NavLink} from "react-router-dom"
import {useTranslation} from "react-i18next"
import clsx from "clsx"
import {SectionTabs, SidebarFooter, SidebarHeader} from "@/features/sidebar"
import {SettingsMenu} from "@/features/auth"
import {formatDateTime} from "@/shared/lib/format.ts"
import {useFreelanceSidebar} from "../../utils/useFreelanceSidebar.ts"
import freelanceSidebarStyles from './freelanceSidebar.module.sass'


export function FreelanceSidebar() {
  const { t, i18n } = useTranslation()
  const { user, activeCount, events, isStats, onOpenSite, onLogout } = useFreelanceSidebar()

  const navClass = ({ isActive }: { isActive: boolean }) =>
    clsx(freelanceSidebarStyles.item, isActive && freelanceSidebarStyles.active)

  return (
    <aside className={freelanceSidebarStyles.container}>
      <SidebarHeader title="Freelance" />

      <SectionTabs />

      <nav className={freelanceSidebarStyles.nav}>
        <span className={freelanceSidebarStyles.label}>{t('freelance.nav.title')}</span>

        <NavLink to="/freelance" className={({ isActive }) => navClass({ isActive: isActive && !isStats })}>
          <span className={freelanceSidebarStyles.icon} aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
              <rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>
            </svg>
          </span>
          <span className={freelanceSidebarStyles.title}>{t('freelance.nav.sites')}</span>
          <span className={freelanceSidebarStyles.count}>{activeCount}</span>
        </NavLink>

        <NavLink to="/freelance/stats" className={navClass}>
          <span className={freelanceSidebarStyles.icon} aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>
            </svg>
          </span>
          <span className={freelanceSidebarStyles.title}>{t('freelance.nav.stats')}</span>
        </NavLink>

        <span className={clsx(freelanceSidebarStyles.label, freelanceSidebarStyles.labelGap)}>{t('freelance.nav.upcoming')}</span>

        {events.length === 0 ? (
          <p className={freelanceSidebarStyles.empty}>{t('freelance.nav.no-upcoming')}</p>
        ) : (
          <ul className={freelanceSidebarStyles.events}>
            {events.map(event => (
              <li key={event.id}>
                <button className={freelanceSidebarStyles.event} data-overdue={event.overdue} onClick={() => onOpenSite(event.site.id)}>
                  <span className={freelanceSidebarStyles.eventDate}>{formatDateTime(event.at, i18n.language)}</span>
                  <span className={freelanceSidebarStyles.eventSite}>{event.site.title}</span>
                  {event.title && <span className={freelanceSidebarStyles.eventTitle}>{event.title}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <SidebarFooter user={user} onLogout={onLogout} actions={<SettingsMenu />} />
    </aside>
  )
}
