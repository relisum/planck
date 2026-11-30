import {useMatch, useNavigate} from "react-router-dom"
import {userApi} from "@/entities/user"
import {siteApi, upcomingEvents} from "@/entities/site"
import {api, queryClient} from "@/shared/api/apiClient.ts"


const UPCOMING_LIMIT = 6

export function useFreelanceSidebar() {
  const navigate = useNavigate()
  const isStats = !!useMatch('/freelance/stats')
  const { data: user } = userApi.useMe()
  const { data: workspace } = siteApi.useWorkspace()

  const sites = workspace?.sites ?? []
  const events = upcomingEvents(sites).slice(0, UPCOMING_LIMIT)

  async function handleLogout() {
    await api('/auth/logout', { method: 'POST' })
    queryClient.setQueryData('me', null)
    navigate('/login', { replace: true })
  }

  return {
    user: user ?? null,
    activeCount: sites.filter(site => site.status === 'active').length,
    events,
    isStats,
    onOpenSite: (id: string) => navigate(`/freelance/site/${id}`),
    onLogout: handleLogout,
  }
}
