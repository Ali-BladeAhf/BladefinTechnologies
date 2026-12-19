'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname, useRouter } from 'next/navigation'
import { useLenis } from 'lenis/react'
import SitePreloaderView from './SitePreloaderView'
import logoFallback from '../assets/bladefin-logo.png'
import { assetSrc } from '../lib/asset'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { LENIS_DURATION } from '../lib/motion'
import { useAppSelector } from '../store/hooks'
import {
  selectSiteLogo,
  selectSiteName,
} from '../store/slices/siteSettingsSlice'
import {
  TRANSITION_EASE,
  TRANSITION_FADE_MS,
  TRANSITION_MIN_VISIBLE_MS,
  TRANSITION_OVERLAY_COLOR,
  TRANSITION_READY_TIMEOUT_MS,
  TRANSITION_WIPE_MS,
  classifyAnchor,
  hrefFromUrl,
  isFirstLoadPreloaderActive,
  isModifiedClick,
  navigateWithTransition,
  nextFrames,
  normalizePathname,
  parseHref,
  prefersReducedMotion,
  setPageTransitionController,
  wait,
  waitForRouteReady,
} from '../lib/pageTransition'
import '../styles/SitePreloader.css'
import '../styles/PageTransition.css'

const PHASE = {
  IDLE: 'idle',
  ARMED: 'armed',
  COVERING: 'covering',
  COVERED: 'covered',
  REVEALING: 'revealing',
}

function currentWipeMs() {
  return prefersReducedMotion() ? TRANSITION_FADE_MS : TRANSITION_WIPE_MS
}

function readScrollY(lenis) {
  if (typeof lenis?.scroll === 'number') return lenis.scroll
  return window.scrollY || document.documentElement.scrollTop || 0
}

/**
 * Public-site page transitions. The first-load preloader is unchanged;
 * this overlay only runs after that intro has finished.
 */
export default function PageTransition({ children }) {
  const router = useRouter()
  const pathname = usePathname()
  const lenis = useLenis()
  const siteName = useAppSelector(selectSiteName)
  const siteLogo = useAppSelector(selectSiteLogo)
  const logoSrc = resolveMediaUrl(siteLogo) || assetSrc(logoFallback)
  const brandName = siteName || 'Bladefin Technologies'

  const [mounted, setMounted] = useState(false)
  const [phase, setPhase] = useState(PHASE.IDLE)
  const [reduced, setReduced] = useState(false)
  const [statusText, setStatusText] = useState('Loading')

  const phaseRef = useRef(PHASE.IDLE)
  const busyRef = useRef(false)
  const runIdRef = useRef(0)
  const pendingHashRef = useRef('')
  const lenisRef = useRef(lenis)
  const pathnameRef = useRef(pathname)
  const routerRef = useRef(router)
  const lockedScrollRef = useRef(0)

  lenisRef.current = lenis
  routerRef.current = router

  const setPhaseSafe = useCallback((next) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  const lockPage = useCallback(() => {
    const html = document.documentElement
    lockedScrollRef.current = readScrollY(lenisRef.current)
    html.classList.add('is-page-transitioning')
    html.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    lenisRef.current?.stop()
  }, [])

  const unlockPage = useCallback(() => {
    const html = document.documentElement
    html.classList.remove('is-page-transitioning')
    html.style.overflow = ''
    document.body.style.overflow = ''
    lenisRef.current?.start()
  }, [])

  const jumpToTop = useCallback(() => {
    window.scrollTo(0, 0)
    lenisRef.current?.scrollTo(0, { immediate: true, force: true })
  }, [])

  const scrollToHash = useCallback(async (hash) => {
    if (!hash) return
    const id = decodeURIComponent(hash.replace(/^#/, ''))
    if (!id) return

    let el = document.getElementById(id)
    for (let attempt = 0; !el && attempt < 20; attempt += 1) {
      await wait(50)
      el = document.getElementById(id)
    }
    if (!el) return

    const reduce = prefersReducedMotion()
    if (lenisRef.current && !reduce) {
      lenisRef.current.scrollTo(el, {
        offset: -24,
        duration: LENIS_DURATION,
      })
      return
    }

    el.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [])

  const finishIdle = useCallback(() => {
    busyRef.current = false
    pendingHashRef.current = ''
    setStatusText('Loading')
    setPhaseSafe(PHASE.IDLE)
    unlockPage()
  }, [setPhaseSafe, unlockPage])

  const runTransition = useCallback(
    async ({
      href,
      replace = false,
      historyMode = 'push',
      instantCover = false,
    }) => {
      if (busyRef.current) return
      if (isFirstLoadPreloaderActive()) return

      const url = parseHref(href)
      if (!url) return

      const destPath = normalizePathname(url.pathname)
      const destHref = hrefFromUrl(url)
      const runId = ++runIdRef.current
      const wipeMs = currentWipeMs()
      const reduce = prefersReducedMotion()

      busyRef.current = true
      pendingHashRef.current = url.hash || ''
      setReduced(reduce)
      setStatusText('Loading')
      lockPage()

      try {
      // Paint one frame off-screen so the wipe has a real starting transform.
      setPhaseSafe(PHASE.ARMED)
      await nextFrames(2)
      if (runId !== runIdRef.current) return

      if (instantCover) {
        setPhaseSafe(PHASE.COVERED)
      } else {
        setPhaseSafe(PHASE.COVERING)
        await wait(wipeMs)
      }

      if (runId !== runIdRef.current) return

      setPhaseSafe(PHASE.COVERED)
      const coveredAt = Date.now()

      // Reset scroll only after the overlay fully covers the viewport.
      jumpToTop()

      if (historyMode === 'push') {
        if (replace) routerRef.current.replace(destHref, { scroll: false })
        else routerRef.current.push(destHref, { scroll: false })
      }

      await waitForRouteReady({
        pathname: destPath,
        timeoutMs: TRANSITION_READY_TIMEOUT_MS,
      })

      if (runId !== runIdRef.current) return

      jumpToTop()
      await nextFrames(2)

      const visibleFor = Date.now() - coveredAt
      if (visibleFor < TRANSITION_MIN_VISIBLE_MS) {
        await wait(TRANSITION_MIN_VISIBLE_MS - visibleFor)
      }

      if (runId !== runIdRef.current) return

      setStatusText('Ready')
      setPhaseSafe(PHASE.REVEALING)
      await wait(wipeMs)

      if (runId !== runIdRef.current) return

      const hash = pendingHashRef.current
      finishIdle()
      if (hash) {
        await nextFrames(2)
        scrollToHash(hash)
        try {
          window.history.replaceState(window.history.state, '', destHref)
        } catch {
          /* ignore */
        }
      }
    } catch {
      if (runId === runIdRef.current) finishIdle()
    }
    },
    [finishIdle, jumpToTop, lockPage, scrollToHash, setPhaseSafe],
  )

  const navigate = useCallback(
    (href, options = {}) =>
      runTransition({
        href,
        replace: Boolean(options.replace),
        historyMode: 'push',
      }),
    [runTransition],
  )

  useEffect(() => {
    setMounted(true)
    setReduced(prefersReducedMotion())
  }, [])

  useEffect(() => {
    setPageTransitionController({ navigate })
    return () => setPageTransitionController(null)
  }, [navigate])

  useEffect(() => {
    if (!mounted) return undefined

    const onClick = (event) => {
      if (event.defaultPrevented || isModifiedClick(event)) return
      if (isFirstLoadPreloaderActive()) return

      const anchor = event.target instanceof Element
        ? event.target.closest('a')
        : null
      if (!anchor) return

      const kind = classifyAnchor(anchor)
      if (kind === 'ignore') return

      if (kind === 'same') {
        event.preventDefault()
        return
      }

      if (kind === 'hash') {
        event.preventDefault()
        const url = parseHref(anchor.href)
        scrollToHash(url?.hash || '')
        if (url?.hash) {
          try {
            window.history.replaceState(window.history.state, '', hrefFromUrl(url))
          } catch {
            /* ignore */
          }
        }
        return
      }

      event.preventDefault()
      if (busyRef.current) return
      navigate(anchor.href)
    }

    const onPopState = () => {
      if (isFirstLoadPreloaderActive()) return
      if (window.location.pathname.startsWith('/cms')) return
      if (busyRef.current) return

      const nextPath = normalizePathname(window.location.pathname)
      if (nextPath === normalizePathname(pathnameRef.current) && !window.location.hash) {
        return
      }

      // Back/forward already changed the URL. Cover immediately, then reveal.
      runTransition({
        href: `${window.location.pathname}${window.location.search}${window.location.hash}`,
        historyMode: 'none',
        instantCover: true,
      })
    }

    document.addEventListener('click', onClick, true)
    window.addEventListener('popstate', onPopState)

    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', onPopState)
    }
  }, [mounted, navigate, runTransition, scrollToHash])

  // Programmatic router.push/replace that skipped the click interceptor.
  useEffect(() => {
    if (!mounted) return undefined
    if (busyRef.current) return undefined
    if (isFirstLoadPreloaderActive()) return undefined
    if (phaseRef.current !== PHASE.IDLE) return undefined

    const nextPath = normalizePathname(pathname)
    const previous = pathnameRef.current
    pathnameRef.current = pathname

    if (!previous || normalizePathname(previous) === nextPath) return undefined
    if (nextPath.startsWith('/cms')) return undefined

    runTransition({
      href: `${window.location.pathname}${window.location.search}${window.location.hash}`,
      historyMode: 'none',
      instantCover: true,
    })
    return undefined
  }, [mounted, pathname, runTransition])

  useEffect(() => {
    pathnameRef.current = pathname
  }, [pathname])

  useEffect(() => {
    return () => {
      runIdRef.current += 1
      unlockPage()
    }
  }, [unlockPage])

  const overlayVisible = mounted && phase !== PHASE.IDLE
  const overlayClass = [
    'page-transition',
    overlayVisible ? `is-${phase}` : '',
    overlayVisible && phase !== PHASE.ARMED ? 'is-animating' : '',
    reduced ? 'is-reduced' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const overlay = mounted ? (
    <div
      className={overlayClass}
      style={{
        '--pt-wipe-ms': `${TRANSITION_WIPE_MS}ms`,
        '--pt-fade-ms': `${TRANSITION_FADE_MS}ms`,
        '--pt-ease': TRANSITION_EASE,
        '--pt-overlay': TRANSITION_OVERLAY_COLOR,
      }}
      aria-hidden={phase === PHASE.IDLE}
    >
      {overlayVisible ? (
        <SitePreloaderView
          className="site-preloader--transition"
          exiting={phase === PHASE.REVEALING}
          statusText={statusText}
          logoSrc={logoSrc}
          brandName={brandName}
          particlesId="site-transition-particles"
        />
      ) : null}
    </div>
  ) : null

  return (
    <>
      {children}
      {overlay ? createPortal(overlay, document.body) : null}
    </>
  )
}

export { navigateWithTransition }
