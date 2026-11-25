'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useConsent } from './useConsent'
import '../styles/CookieBanner.css'

const BODY_CLASS = 'cookie-banner-visible'

function CtaArrow() {
  return (
    <span className="cookie-banner__btn-icon" aria-hidden="true">
      <span className="cookie-banner__btn-arrow">→</span>
    </span>
  )
}

function removeOrphanBanners() {
  if (typeof document === 'undefined') return
  document.querySelectorAll('.cookie-banner').forEach((node) => {
    // Only remove nodes React is not managing (no fiber = SSR leftover).
    const hasFiber = Reflect.ownKeys(node).some((key) =>
      String(key).startsWith('__reactFiber'),
    )
    if (!hasFiber) node.remove()
  })
}

/**
 * Non-blocking bottom banner shown on first visit (or after CONSENT_VERSION bump).
 *
 * Principles:
 *  - "Accept all" and "Reject non-essential" have equal size, weight and visual prominence.
 *  - No dark patterns, no pre-ticked boxes.
 *  - Disappears immediately after any choice — no reload needed.
 *  - Client-only render so SSR never leaves unclickable leftover markup.
 */
export function CookieBanner() {
  const { ready, hasDecided, acceptAll, rejectAll, openPreferences } = useConsent()
  const isVisible = Boolean(ready && !hasDecided)

  // Push the footer up so there is a clear gap above the fixed banner.
  useEffect(() => {
    if (!isVisible) {
      document.body.classList.remove(BODY_CLASS)
      removeOrphanBanners()
      return undefined
    }
    document.body.classList.add(BODY_CLASS)
    return () => document.body.classList.remove(BODY_CLASS)
  }, [isVisible])

  // Sweep orphans on mount (hydration leftovers from older builds).
  useEffect(() => {
    removeOrphanBanners()
  }, [])

  if (!isVisible) return null

  return (
    <div
      className="cookie-banner"
      role="region"
      aria-label="Cookie consent"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="cookie-banner__inner">
        <p className="cookie-banner__text">
          We use cookies to understand how visitors use our site and to improve
          it.{' '}
          <Link href="/cookies" className="cookie-banner__notice-link">
            Cookie Notice
          </Link>
        </p>

        <div
          className="cookie-banner__actions"
          role="group"
          aria-label="Cookie consent choices"
        >
          <button
            type="button"
            className="cookie-banner__btn cookie-banner__btn--reject"
            onClick={rejectAll}
          >
            <span>Reject non-essential</span>
            <CtaArrow />
          </button>
          <button
            type="button"
            className="cookie-banner__btn cookie-banner__btn--accept"
            onClick={acceptAll}
          >
            <span>Accept all</span>
            <CtaArrow />
          </button>
          <button
            type="button"
            className="cookie-banner__btn cookie-banner__btn--manage"
            onClick={openPreferences}
          >
            <span>Manage preferences</span>
            <CtaArrow />
          </button>
        </div>
      </div>
    </div>
  )
}
