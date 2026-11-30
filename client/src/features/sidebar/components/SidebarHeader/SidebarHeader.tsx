import {ToggleTheme} from "@/shared/components/toggleTheme/ToggleTheme.tsx"
import sidebarHeaderStyles from './sidebarHeader.module.sass'


interface SidebarHeaderProps {
  title?: string
}

export function SidebarHeader({ title = 'Dashboard' }: SidebarHeaderProps) {
  return (
    <div className={sidebarHeaderStyles.container}>
      <h1 className={sidebarHeaderStyles.logo}>{title}</h1>
      <ToggleTheme />
    </div>
  )
}
