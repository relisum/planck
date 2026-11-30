import {Route, Routes} from "react-router-dom"
import {FreelanceSidebar, SitesView, StatsView} from "@/widgets/freelance"
import {useBoardLiveUpdates} from "@/entities/board"


export function FreelancePage() {
  useBoardLiveUpdates()

  return (
    <>
      <title>Freelance | Planck</title>
      <FreelanceSidebar />
      <Routes>
        <Route path="stats" element={<StatsView />} />
        <Route path="*" element={<SitesView />} />
      </Routes>
    </>
  )
}
