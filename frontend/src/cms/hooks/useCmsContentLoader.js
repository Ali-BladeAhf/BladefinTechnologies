'use client'

import { useEffect, useRef, useState } from 'react'

/** Content-area loader: wait for API, and always show for at least this long. */
export const CMS_CONTENT_LOADER_MS = 5000

/**
 * Shared CMS content loader for dashboard pages.
 * Keeps header/tabs visible; loader only fills the panel below.
 * Page load / sidebar navigation: holds until server responds AND at least 5s
 * (Hero is the default tab, so this is the hero-panel loader on entry).
 * Tab switch: shows the same 5s content-area loader.
 */
export function useCmsContentLoader({
  hasData,
  loadStatus,
  initialTabId = null,
}) {
  const [holdLoader, setHoldLoader] = useState(true)
  const [tabLoading, setTabLoading] = useState(false)
  const [activeId, setActiveId] = useState(initialTabId)
  const tabTimerRef = useRef(null)

  useEffect(() => {
    setHoldLoader(true)
    const timer = window.setTimeout(
      () => setHoldLoader(false),
      CMS_CONTENT_LOADER_MS,
    )
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    return () => {
      if (tabTimerRef.current) window.clearTimeout(tabTimerRef.current)
    }
  }, [])

  const serverPending =
    !hasData && (loadStatus === 'loading' || loadStatus === 'idle')
  const pageLoading = holdLoader || serverPending
  const contentLoading = pageLoading || tabLoading
  const loadFailed = !hasData && !pageLoading && !tabLoading

  function selectTab(nextId) {
    if (nextId === activeId || tabLoading || holdLoader) return false
    setTabLoading(true)
    setActiveId(nextId)
    if (tabTimerRef.current) window.clearTimeout(tabTimerRef.current)
    tabTimerRef.current = window.setTimeout(() => {
      setTabLoading(false)
      tabTimerRef.current = null
    }, CMS_CONTENT_LOADER_MS)
    return true
  }

  return {
    activeId,
    setActiveId,
    selectTab,
    holdLoader,
    tabLoading,
    pageLoading,
    contentLoading,
    loadFailed,
    serverPending,
  }
}

