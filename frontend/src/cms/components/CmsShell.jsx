'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import CmsSidebar from './CmsSidebar'
import CmsHeader from './CmsHeader'
import '../styles/CmsShell.css'

export default function CmsShell({ children }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const closeSidebar = useCallback(() => setSidebarOpen(false), [])
  const toggleSidebar = useCallback(() => setSidebarOpen((open) => !open), [])

  useEffect(() => {
    closeSidebar()
  }, [pathname, closeSidebar])

  useEffect(() => {
    if (!sidebarOpen) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeSidebar()
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [sidebarOpen, closeSidebar])

  return (
    <div className={`cms-shell${sidebarOpen ? ' is-sidebar-open' : ''}`}>
      <CmsSidebar onNavigate={closeSidebar} />

      <button
        type="button"
        className="cms-shell__backdrop"
        aria-label="Close navigation"
        tabIndex={sidebarOpen ? 0 : -1}
        onClick={closeSidebar}
      />

      <div className="cms-shell__main">
        <CmsHeader onMenuClick={toggleSidebar} />
        <main className="cms-shell__content">{children}</main>
      </div>
    </div>
  )
}
