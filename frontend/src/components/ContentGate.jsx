'use client'

import { useEffect, useMemo, useState } from 'react'
import SitePreloader from './SitePreloader'
import { useAppSelector } from '../store/hooks'
import { selectHomeMetaStatus } from '../store/slices/home/homeMetaSlice'
import { selectHeroStatus } from '../store/slices/home/heroSlice'

const MIN_MS = 1400
const MAX_MS = 12000
const SETTLE_MS = 180

function isSettled(status) {
  return status === 'succeeded' || status === 'failed'
}

/**
 * Shows a brand preloader while critical public CMS data hydrates.
 * Children stay painted underneath so the exit is a clean white fade.
 */
export default function ContentGate({ children }) {
  const homeMetaStatus = useAppSelector(selectHomeMetaStatus)
  const heroStatus = useAppSelector(selectHeroStatus)
  const settingsStatus = useAppSelector((s) => s.siteSettings.status)
  const servicesStatus = useAppSelector((s) => s.services.status)

  const [minElapsed, setMinElapsed] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), MIN_MS)
    const maxTimer = window.setTimeout(() => setTimedOut(true), MAX_MS)
    return () => {
      window.clearTimeout(minTimer)
      window.clearTimeout(maxTimer)
    }
  }, [])

  const checks = useMemo(
    () => [
      { key: 'settings', settled: isSettled(settingsStatus) },
      { key: 'services', settled: isSettled(servicesStatus) },
      { key: 'home', settled: isSettled(homeMetaStatus) },
      { key: 'hero', settled: isSettled(heroStatus) },
    ],
    [settingsStatus, servicesStatus, homeMetaStatus, heroStatus],
  )

  const settledCount = checks.filter((c) => c.settled).length
  const dataReady = settledCount === checks.length

  useEffect(() => {
    if (!(timedOut || (dataReady && minElapsed))) {
      setSettled(false)
      return undefined
    }

    let raf1 = 0
    let raf2 = 0
    const settleTimer = window.setTimeout(() => {
      // Two frames lets the home layout paint under the overlay before fade.
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => setSettled(true))
      })
    }, SETTLE_MS)

    return () => {
      window.clearTimeout(settleTimer)
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
    }
  }, [timedOut, dataReady, minElapsed])

  const active = !settled

  const statusLabel = useMemo(() => {
    if (timedOut || dataReady) return 'Opening Bladefin'
    if (!isSettled(settingsStatus)) return 'Loading studio'
    if (!isSettled(servicesStatus)) return 'Syncing services'
    if (!isSettled(homeMetaStatus) || !isSettled(heroStatus)) {
      return 'Composing homepage'
    }
    return 'Almost there'
  }, [
    timedOut,
    dataReady,
    settingsStatus,
    servicesStatus,
    homeMetaStatus,
    heroStatus,
  ])

  return (
    <SitePreloader active={active} statusLabel={statusLabel}>
      {children}
    </SitePreloader>
  )
}
