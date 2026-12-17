'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import ParticlesBackground, {
  AppParticlesProvider,
  preloaderParticleOptions,
} from '../../components/ParticlesBackground'
import logoFallback from '../../assets/bladefin-logo.png'
import { assetSrc } from '../../lib/asset'
import { resolveMediaUrl } from '../../lib/mediaUrl'
import { useAppSelector } from '../../store/hooks'
import {
  selectSiteLogo,
  selectSiteName,
} from '../../store/slices/siteSettingsSlice'
import '../styles/CmsPreloader.css'

const SESSION_KEY = 'bladefin-cms-preloader-seen'
const MIN_MS = 1400
const MAX_MS = 5000

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Fly the horizontal CMS brand into the auth card brand.
 * Morph sizes to the left-column brand, keep the overlay up until swap —
 * that removes the reveal jerk.
 */
function playCmsBrandHandoff({ rootEl, onDone }) {
  const brandEl = rootEl.querySelector('.cms-preloader__brand')
  const authBrand = document.querySelector('.cms-auth__brand')
  const preLogo = brandEl?.querySelector('.cms-preloader__logo')
  const authLogo = authBrand?.querySelector('.cms-auth__brand-logo')
  const authName = authBrand?.querySelector('.cms-auth__brand-name')
  const authTag = authBrand?.querySelector('.cms-auth__brand-tag')
  const particles = rootEl.querySelector('.cms-preloader__particles')
  const glow = rootEl.querySelector('.cms-preloader__glow')
  const loader = rootEl.querySelector('.cms-preloader__loader')

  if (!brandEl || !authBrand || !preLogo || !authLogo || prefersReducedMotion()) {
    const tl = gsap.timeline({ onComplete: onDone })
    tl.to(rootEl, { opacity: 0, duration: 0.35, ease: 'power2.out' })
    return tl
  }

  const fromBrand = brandEl.getBoundingClientRect()
  const toBrand = authBrand.getBoundingClientRect()
  const dx = toBrand.left - fromBrand.left
  const dy = toBrand.top - fromBrand.top

  const authLogoStyle = getComputedStyle(authLogo)
  const authNameStyle = authName ? getComputedStyle(authName) : null
  const authTagStyle = authTag ? getComputedStyle(authTag) : null
  const authBrandStyle = getComputedStyle(authBrand)

  const flyer = brandEl.cloneNode(true)
  flyer.classList.add('cms-preloader__brand--fly')
  flyer.setAttribute('aria-hidden', 'true')
  document.body.appendChild(flyer)

  const flyLogo = flyer.querySelector('.cms-preloader__logo')
  const flyName = flyer.querySelector('.cms-preloader__name')
  const flyTag = flyer.querySelector('.cms-preloader__tag')
  const flyText = flyer.querySelector('.cms-preloader__brand-text')

  gsap.set(brandEl, { opacity: 0 })
  gsap.set(authBrand, { opacity: 0 })
  gsap.set(flyer, {
    position: 'fixed',
    left: fromBrand.left,
    top: fromBrand.top,
    width: fromBrand.width,
    height: 'auto',
    margin: 0,
    x: 0,
    y: 0,
    scale: 1,
    transformOrigin: 'top left',
    zIndex: 10002,
    pointerEvents: 'none',
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'flex-end',
    columnGap: authBrandStyle.columnGap || '0.55rem',
    overflow: 'hidden',
  })

  const tl = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      gsap.set(authBrand, { clearProps: 'opacity' })
      flyer.remove()
      onDone()
    },
  })

  // Clear chrome first; keep the solid white overlay until the brand lands.
  tl.to(
    [loader, glow, particles].filter(Boolean),
    { opacity: 0, duration: 0.22, ease: 'power2.out' },
    0,
  )

  tl.to(
    flyer,
    {
      x: dx,
      y: dy,
      width: toBrand.width,
      duration: 0.78,
    },
    0.08,
  )

  if (flyLogo) {
    tl.to(
      flyLogo,
      {
        width: authLogoStyle.width,
        duration: 0.78,
      },
      0.08,
    )
  }

  if (flyName && authNameStyle) {
    tl.to(
      flyName,
      {
        fontSize: authNameStyle.fontSize,
        letterSpacing: authNameStyle.letterSpacing,
        lineHeight: authNameStyle.lineHeight,
        duration: 0.78,
      },
      0.08,
    )
  }

  if (flyTag && authTagStyle) {
    tl.to(
      flyTag,
      {
        fontSize: authTagStyle.fontSize,
        letterSpacing: authTagStyle.letterSpacing,
        lineHeight: authTagStyle.lineHeight,
        duration: 0.78,
      },
      0.08,
    )
  }

  if (flyText) {
    tl.to(
      flyText,
      {
        gap: '0.15rem',
        duration: 0.78,
      },
      0.08,
    )
  }

  // Swap only after the flyer matches the left-column brand, then fade overlay.
  tl.add(() => {
    gsap.set(authBrand, { clearProps: 'opacity' })
    flyer.remove()
  })

  tl.to(rootEl, {
    opacity: 0,
    duration: 0.32,
    ease: 'power2.out',
  })

  return tl
}

/**
 * CMS auth first-load preloader (separate from the public site preloader).
 * Paints the sign-in screen underneath, then hands the brand into `.cms-auth__brand`.
 */
export default function CmsPreloader({ children }) {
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
  const [active, setActive] = useState(true)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        setSkip(true)
        setVisible(false)
        setActive(false)
      }
    } catch {
      /* private mode */
    }
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || skip) return undefined
    const minTimer = window.setTimeout(() => setActive(false), MIN_MS)
    const maxTimer = window.setTimeout(() => setActive(false), MAX_MS)
    return () => {
      window.clearTimeout(minTimer)
      window.clearTimeout(maxTimer)
    }
  }, [mounted, skip])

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

    const raf = window.requestAnimationFrame(() => {
      exitTween.current = playCmsBrandHandoff({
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
      document.querySelectorAll('.cms-preloader__brand--fly').forEach((node) => {
        node.remove()
      })
      const authBrand = document.querySelector('.cms-auth__brand')
      if (authBrand) gsap.set(authBrand, { clearProps: 'opacity' })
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
  const statusText = exiting ? 'Ready' : 'Opening CMS'

  return (
    <>
      {showOverlay ? (
        <div
          ref={rootRef}
          className={`cms-preloader${exiting ? ' is-exiting' : ''}`}
          role="status"
          aria-live="polite"
          aria-busy={!exiting}
          aria-label="Loading Bladefin CMS"
        >
          <AppParticlesProvider>
            <ParticlesBackground
              id="cms-preloader-particles"
              className="cms-preloader__particles"
              options={preloaderParticleOptions}
            />
          </AppParticlesProvider>

          <div className="cms-preloader__glow" aria-hidden="true" />

          <div className="cms-preloader__stage">
            <div className="cms-preloader__brand" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="cms-preloader__logo"
                src={logoSrc}
                alt=""
                width={32}
                height={32}
                decoding="async"
              />
              <div className="cms-preloader__brand-text">
                <p className="cms-preloader__name">{brandName}</p>
                <p className="cms-preloader__tag">
                  Built to last, not just to ship
                </p>
              </div>
            </div>

            <div className="cms-preloader__loader">
              <div className="cms-preloader__wave" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <p className="cms-preloader__status">{statusText}</p>
            </div>
          </div>
        </div>
      ) : null}

      <div
        className={`cms-preloader-shell${shellBooting ? ' is-booting' : ''}`}
        aria-hidden={shellBooting ? true : undefined}
        {...(shellBooting ? { inert: true } : {})}
      >
        {children}
      </div>
    </>
  )
}
