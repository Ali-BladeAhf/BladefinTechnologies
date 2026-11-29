'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import CmsSidebar from './CmsSidebar'
import CmsHeader from './CmsHeader'
import '../styles/CmsShell.css'

function restoreNativeCmsScroll() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const { body } = document

  root.classList.remove('lenis', 'lenis-smooth', 'lenis-scrolling', 'lenis-stopped')
  body?.classList.remove('lenis', 'lenis-smooth', 'lenis-scrolling', 'lenis-stopped')

  // Prefer document scrolling for CMS dashboards (avoid nested scroll traps).
  root.style.overflow = ''
  root.style.height = ''
  root.style.overscrollBehavior = ''
  if (body) {
    body.style.overflow = ''
    body.style.height = ''
    body.style.overscrollBehavior = ''
  }
}

export default function CmsShell({ children }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const closeSidebar = useCallback(() => setSidebarOpen(false), [])
  const toggleSidebar = useCallback(() => setSidebarOpen((open) => !open), [])

  useEffect(() => {
    restoreNativeCmsScroll()
    return () => {
      restoreNativeCmsScroll()
    }
  }, [])

  useEffect(() => {
    restoreNativeCmsScroll()
  }, [pathname])

  useEffect(() => {
    closeSidebar()
    document
      .querySelector('.cms-shell__content')
      ?.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname, closeSidebar])

  useEffect(() => {
    if (!sidebarOpen) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeSidebar()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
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
