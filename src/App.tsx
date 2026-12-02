import { useEffect } from "react"
import { Navigate, Route, Routes, useLocation } from "react-router-dom"
import { ItemPage } from "@/pages/ItemPage"
import { JobFormPage } from "@/pages/JobFormPage"
import { JobPage } from "@/pages/JobPage"
import { JobsPage } from "@/pages/JobsPage"

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<JobsPage />} />
        <Route path="/jobs/new" element={<JobFormPage />} />
        <Route path="/jobs/:jobId/edit" element={<JobFormPage />} />
        <Route path="/jobs/:jobId/items/:listId/:itemId" element={<ItemPage />} />
        <Route path="/jobs/:jobId" element={<JobPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
