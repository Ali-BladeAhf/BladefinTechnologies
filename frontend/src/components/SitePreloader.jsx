'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import ParticlesBackground, {
  AppParticlesProvider,
  preloaderParticleOptions,
} from './ParticlesBackground'
import logoFallback from '../assets/bladefin-logo.png'
import { assetSrc } from '../lib/asset'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import {
  selectSiteLogo,
  selectSiteName,
} from '../store/slices/siteSettingsSlice'
import '../styles/SitePreloader.css'

const SESSION_KEY = 'bladefin-preloader-seen'

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Fly the horizontal brand lockup into the navbar.
 * Position only (uniform scale) — never scaleX/scaleY independently,
 * so the logo + wordmark stay side-by-side.
 */
function playBrandHandoff({ rootEl, onDone }) {
  const brandEl = rootEl.querySelector('.site-preloader__brand')
  const navBrand = document.querySelector('.navbar-shell .navbar__brand')
  const preLogo = brandEl?.querySelector('.site-preloader__logo')
  const navLogo = navBrand?.querySelector('.navbar__logo')
  const particles = rootEl.querySelector('.site-preloader__particles')
  const glow = rootEl.querySelector('.site-preloader__glow')
  const loader = rootEl.querySelector('.site-preloader__loader')

  if (!brandEl || !navBrand || !preLogo || !navLogo || prefersReducedMotion()) {
    const tl = gsap.timeline({ onComplete: onDone })
    tl.to(rootEl, { opacity: 0, duration: 0.35, ease: 'power2.out' })
    return tl
  }

  const fromBrand = brandEl.getBoundingClientRect()
  const fromLogo = preLogo.getBoundingClientRect()
  const toLogo = navLogo.getBoundingClientRect()

  // Move by logo→logo delta so the mark lands exactly on the navbar logo.
  const dx = toLogo.left - fromLogo.left
  const dy = toLogo.top - fromLogo.top

  const flyer = brandEl.cloneNode(true)
  flyer.classList.add('site-preloader__brand--fly')
  flyer.setAttribute('aria-hidden', 'true')
  document.body.appendChild(flyer)

  gsap.set(brandEl, { opacity: 0 })
  gsap.set(navBrand, { opacity: 0 })
  gsap.set(flyer, {
    position: 'fixed',
    left: fromBrand.left,
    top: fromBrand.top,
    width: 'auto',
    height: 'auto',
    margin: 0,
    x: 0,
    y: 0,
    scale: 1,
    transformOrigin: 'left bottom',
    zIndex: 10002,
    pointerEvents: 'none',
    display: 'inline-flex',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'flex-end',
    columnGap: '0.65rem',
    whiteSpace: 'nowrap',
  })

  const tl = gsap.timeline({
    onComplete: () => {
      gsap.set(navBrand, { clearProps: 'opacity' })
      flyer.remove()
      onDone()
    },
  })

  tl.to(
    [loader, glow, particles].filter(Boolean),
    { opacity: 0, duration: 0.25, ease: 'power2.out' },
    0,
  )

  // Soft settle pulse (uniform scale only — keeps layout horizontal).
  tl.to(
    flyer,
    {
      scale: 0.94,
      duration: 0.16,
      ease: 'power2.out',
    },
    0.05,
  )

  tl.to(
    flyer,
    {
      x: dx,
      y: dy,
      scale: 1,
      duration: 0.78,
      ease: 'power3.inOut',
    },
    0.18,
  )

  tl.to(
    rootEl,
    {
      opacity: 0,
      duration: 0.4,
      ease: 'power2.inOut',
    },
    0.35,
  )

  // Instant handoff at arrival — no fade gap that causes a jerk.
  tl.add(() => {
    gsap.set(navBrand, { clearProps: 'opacity' })
    gsap.set(flyer, { opacity: 0 })
  }, 0.94)

  return tl
}

/**
 * Full-viewport brand preloader with a particle constellation.
 * On exit, GSAP squishes the logo into the navbar brand.
 */
export default function SitePreloader({
  active,
  statusLabel = 'Preparing experience',
  children,
}) {
  const siteName = useAppSelector(selectSiteName)
  const siteLogo = useAppSelector(selectSiteLogo)
  const logoSrc = resolveMediaUrl(siteLogo) || assetSrc(logoFallback)
  const brandName = siteName || 'Bladefin Technologies'

  const rootRef = useRef(null)
  const exitTween = useRef(null)

  const [mounted, setMounted] = useState(false)
  const [skip, setSkip] = useState(false)
  const [visible, setVisible] = useState(true)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        setSkip(true)
        setVisible(false)
      }
    } catch {
      /* private mode */
    }
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || skip || !visible || active) return undefined

    setExiting(true)
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      /* private mode */
    }

    const rootEl = rootRef.current
    if (!rootEl) {
      setVisible(false)
      setExiting(false)
      return undefined
    }

    // Let the home layout paint one frame under the overlay before handoff.
    const raf = window.requestAnimationFrame(() => {
      exitTween.current = playBrandHandoff({
        rootEl,
        onDone: () => {
          setVisible(false)
          setExiting(false)
          exitTween.current = null
        },
      })
    })

    return () => {
      window.cancelAnimationFrame(raf)
      exitTween.current?.kill()
      exitTween.current = null
      document.querySelectorAll('.site-preloader__brand--fly').forEach((node) => {
        node.remove()
      })
      const navBrand = document.querySelector('.navbar-shell .navbar__brand')
      if (navBrand) gsap.set(navBrand, { clearProps: 'opacity' })
    }
  }, [active, mounted, skip, visible])

  useEffect(() => {
    const locking = !mounted || (visible && !skip)
    if (!locking) return undefined

    const html = document.documentElement
    const body = document.body
    const prevHtmlOverflow = html.style.overflow
    const prevBodyOverflow = body.style.overflow

    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    window.scrollTo(0, 0)

    return () => {
      html.style.overflow = prevHtmlOverflow
      body.style.overflow = prevBodyOverflow
      window.scrollTo(0, 0)
    }
  }, [mounted, visible, skip])

  const showOverlay = !mounted || (visible && !skip)
  const shellBooting = showOverlay
  const statusText = exiting ? 'Ready' : statusLabel

  return (
    <>
      {showOverlay ? (
        <div
          ref={rootRef}
          className={`site-preloader${exiting ? ' is-exiting' : ''}`}
          role="status"
          aria-live="polite"
          aria-busy={!exiting}
          aria-label="Loading Bladefin Technologies"
        >
          <AppParticlesProvider>
            <ParticlesBackground
              id="site-preloader-particles"
              className="site-preloader__particles"
              options={preloaderParticleOptions}
            />
          </AppParticlesProvider>

          <div className="site-preloader__glow" aria-hidden="true" />

          <div className="site-preloader__stage">
            <div className="site-preloader__brand" aria-hidden="true">
              <img
                className="site-preloader__logo"
                src={logoSrc}
                alt=""
                width={32}
                height={32}
                decoding="async"
              />
              <div className="site-preloader__brand-text">
                <p className="site-preloader__name">{brandName}</p>
                <p className="site-preloader__tag">
                  Built to last, not just to ship
                </p>
              </div>
            </div>

            <div className="site-preloader__loader">
              <div className="site-preloader__wave" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <p className="site-preloader__status">{statusText}</p>
            </div>
          </div>
        </div>
      ) : null}

      <div
        className={`site-shell${shellBooting ? ' is-booting' : ''}`}
        aria-hidden={shellBooting ? true : undefined}
        {...(shellBooting ? { inert: true } : {})}
      >
        {children}
      </div>
    </>
  )
}
