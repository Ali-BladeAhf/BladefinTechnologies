'use client'

/**
 * Google Analytics 4 adapter.
 *
 * Configuration:
 *   Set NEXT_PUBLIC_ANALYTICS_ID=G-XXXXXXXXXX in .env (or .env.local).
 *   If empty, analytics NEVER loads.
 *
 * Consent:
 *   Call initAnalytics() only after the visitor opts in to analytics cookies.
 *   ConsentProvider already does this.
 */

import { loadScriptOnce } from '../consent/scriptLoader'

let _initialized = false

/**
 * Official gtag signature — must push the Arguments object, not a rest-array.
 * Using (...args) + push(args) breaks GA cookie / config handling.
 */
function gtag() {
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push(arguments)
}

/**
 * Initialises Google Analytics 4.
 * Only runs when NEXT_PUBLIC_ANALYTICS_ID is set AND this function is called after consent.
 * Safe to call multiple times — runs only once per page load.
 */
export function initAnalytics() {
  const id = process.env.NEXT_PUBLIC_ANALYTICS_ID
  if (!id || _initialized) return
  _initialized = true

  window.dataLayer = window.dataLayer || []

  // Grant analytics storage, then load and configure GA4
  gtag('consent', 'update', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })

  loadScriptOnce(
    `https://www.googletagmanager.com/gtag/js?id=${id}`,
    { async: '' },
    true
  )
    .then(() => {
      gtag('js', new Date())
      gtag('config', id)
    })
    .catch(() => {
      // Script failed to load — allow a later retry after another consent grant
      _initialized = false
    })
}

/**
 * Stops analytics and removes identifiable analytics cookies.
 * Reloads the page to guarantee a clean state (a running script cannot be unloaded).
 *
 * Called when consent is withdrawn after analytics was already initialised.
 */
export function teardownAnalytics() {
  if (!_initialized) return
  _initialized = false

  try {
    gtag('consent', 'update', {
      analytics_storage: 'denied',
    })
  } catch {
    // ignore — page will reload anyway
  }

  // Remove cookies whose names match patterns registered in cookieRegistry.js
  const patterns = ['_ga']
  document.cookie.split(';').forEach((c) => {
    const name = c.trim().split('=')[0]
    if (patterns.some((p) => name.startsWith(p))) {
      const base = `${name}=; Path=/; Max-Age=0; SameSite=Lax`
      document.cookie = base
      document.cookie = `${base}; Domain=.${location.hostname}`
    }
  })

  // Reload to prevent any in-flight analytics events from firing
  window.location.reload()
}
