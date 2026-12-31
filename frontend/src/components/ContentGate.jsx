'use client'

import { useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import SitePreloader from './SitePreloader'
import { useAppSelector } from '../store/hooks'
import { selectHomeMetaStatus } from '../store/slices/home/homeMetaSlice'
import { selectHeroStatus } from '../store/slices/home/heroSlice'
import { selectAboutMetaStatus } from '../store/slices/about/aboutMetaSlice'
import { selectAboutHeroStatus } from '../store/slices/about/aboutHeroSlice'
import { selectIndustriesMetaStatus } from '../store/slices/industries/industriesMetaSlice'
import { selectIndustriesHeroStatus } from '../store/slices/industries/industriesHeroSlice'
import { selectWorkMetaStatus } from '../store/slices/work/workMetaSlice'
import { selectWorkHeroStatus } from '../store/slices/work/workHeroSlice'
import { selectContactMetaStatus } from '../store/slices/contact/contactMetaSlice'
import { selectContactHeroStatus } from '../store/slices/contact/contactHeroSlice'
import { selectCareersMetaStatus } from '../store/slices/careers/careersMetaSlice'
import { selectCareersHeroStatus } from '../store/slices/careers/careersHeroSlice'
import { selectContentKeyStatus } from '../store/slices/contentSlice'

const MIN_MS = 1400
const MAX_MS = 12000
const SETTLE_MS = 180

const LEGAL_KEYS = {
  '/faq': 'legal-faq',
  '/privacy': 'legal-privacy',
  '/terms': 'legal-terms',
  '/cookies': 'legal-cookies',
}

function isSettled(status) {
  return status === 'succeeded' || status === 'failed'
}

function normalizePath(pathname) {
  if (!pathname) return '/'
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1)
  return pathname
}

/**
 * Shows a brand preloader while critical public CMS data hydrates.
 * Children stay painted underneath so the exit is a clean white fade.
 */
export default function ContentGate({ children }) {
  const pathname = normalizePath(usePathname())
  const settingsStatus = useAppSelector((s) => s.siteSettings.status)
  const servicesStatus = useAppSelector((s) => s.services.status)
  const locationStatus = useAppSelector(selectContentKeyStatus('location'))
  const homeMetaStatus = useAppSelector(selectHomeMetaStatus)
  const heroStatus = useAppSelector(selectHeroStatus)
  const aboutMetaStatus = useAppSelector(selectAboutMetaStatus)
  const aboutHeroStatus = useAppSelector(selectAboutHeroStatus)
  const industriesMetaStatus = useAppSelector(selectIndustriesMetaStatus)
  const industriesHeroStatus = useAppSelector(selectIndustriesHeroStatus)
  const workMetaStatus = useAppSelector(selectWorkMetaStatus)
  const workHeroStatus = useAppSelector(selectWorkHeroStatus)
  const contactMetaStatus = useAppSelector(selectContactMetaStatus)
  const contactHeroStatus = useAppSelector(selectContactHeroStatus)
  const careersMetaStatus = useAppSelector(selectCareersMetaStatus)
  const careersHeroStatus = useAppSelector(selectCareersHeroStatus)
  const jobsStatus = useAppSelector((s) => s.jobs.status)
  const faqStatus = useAppSelector(selectContentKeyStatus('legal-faq'))
  const privacyStatus = useAppSelector(selectContentKeyStatus('legal-privacy'))
  const termsStatus = useAppSelector(selectContentKeyStatus('legal-terms'))
  const cookiesStatus = useAppSelector(selectContentKeyStatus('legal-cookies'))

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

  const checks = useMemo(() => {
    const shared = [
      { key: 'settings', settled: isSettled(settingsStatus) },
      { key: 'services', settled: isSettled(servicesStatus) },
      { key: 'location', settled: isSettled(locationStatus) },
    ]

    if (pathname === '/') {
      return [
        ...shared,
        { key: 'home', settled: isSettled(homeMetaStatus) },
        { key: 'hero', settled: isSettled(heroStatus) },
      ]
    }
    if (pathname.startsWith('/about')) {
      return [
        ...shared,
        { key: 'about', settled: isSettled(aboutMetaStatus) },
        { key: 'hero', settled: isSettled(aboutHeroStatus) },
      ]
    }
    if (pathname.startsWith('/industries')) {
      return [
        ...shared,
        { key: 'industries', settled: isSettled(industriesMetaStatus) },
        { key: 'hero', settled: isSettled(industriesHeroStatus) },
      ]
    }
    if (pathname.startsWith('/work')) {
      return [
        ...shared,
        { key: 'work', settled: isSettled(workMetaStatus) },
        { key: 'hero', settled: isSettled(workHeroStatus) },
      ]
    }
    if (pathname.startsWith('/contact')) {
      return [
        ...shared,
        { key: 'contact', settled: isSettled(contactMetaStatus) },
        { key: 'hero', settled: isSettled(contactHeroStatus) },
      ]
    }
    if (pathname.startsWith('/careers')) {
      return [
        ...shared,
        { key: 'careers', settled: isSettled(careersMetaStatus) },
        { key: 'hero', settled: isSettled(careersHeroStatus) },
        { key: 'jobs', settled: isSettled(jobsStatus) },
      ]
    }

    const legalKey = LEGAL_KEYS[pathname]
    if (legalKey) {
      const legalStatus = {
        'legal-faq': faqStatus,
        'legal-privacy': privacyStatus,
        'legal-terms': termsStatus,
        'legal-cookies': cookiesStatus,
      }[legalKey]
      return [...shared, { key: legalKey, settled: isSettled(legalStatus) }]
    }

    return shared
  }, [
    pathname,
    settingsStatus,
    servicesStatus,
    locationStatus,
    homeMetaStatus,
    heroStatus,
    aboutMetaStatus,
    aboutHeroStatus,
    industriesMetaStatus,
    industriesHeroStatus,
    workMetaStatus,
    workHeroStatus,
    contactMetaStatus,
    contactHeroStatus,
    careersMetaStatus,
    careersHeroStatus,
    jobsStatus,
    faqStatus,
    privacyStatus,
    termsStatus,
    cookiesStatus,
  ])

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
    if (pathname === '/' && (!isSettled(homeMetaStatus) || !isSettled(heroStatus))) {
      return 'Composing homepage'
    }
    return 'Almost there'
  }, [
    timedOut,
    dataReady,
    settingsStatus,
    servicesStatus,
    pathname,
    homeMetaStatus,
    heroStatus,
  ])

  return (
    <SitePreloader active={active} statusLabel={statusLabel}>
      {children}
    </SitePreloader>
  )
}
