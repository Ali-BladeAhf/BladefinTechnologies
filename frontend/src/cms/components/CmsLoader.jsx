'use client'

import '../styles/CmsLoader.css'

/**
 * From Uiverse.io by satyamchaudharydev - https://uiverse.io/satyamchaudharydev/red-cow-21
 * MIT License, Copyright (c) satyamchaudharydev (satyam)
 */
function CmsScreenBar({ className = '' }) {
  return (
    <span
      className={`cms-screen-bar${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  )
}

/** Content-area page loader — keep page headings/actions outside this component. */
export function CmsPageLoader({ label = 'Loading', className = '' }) {
  return (
    <div
      className={`cms-loader cms-loader--page${className ? ` ${className}` : ''}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <CmsScreenBar />
    </div>
  )
}

/**
 * Dashboard content-panel loader (no card background).
 * Keep page title, actions, and tabs outside this wrapper.
 * Used for page entry (default Hero tab) and section-tab switches.
 */
export function CmsContentAreaLoader({ label = 'Loading' }) {
  return (
    <div className="cms-home__tabpanel cms-home__tabpanel--loading">
      <CmsPageLoader label={label} />
    </div>
