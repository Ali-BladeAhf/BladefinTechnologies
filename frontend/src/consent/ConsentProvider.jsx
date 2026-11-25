'use client'

import { createContext, useState, useCallback, useEffect } from 'react'
import { getConsent, setConsent } from './consentStore'
import { logConsent } from './consentLogger'
import { isGpcEnabled } from './gpc'
import { CONSENT_VERSION, CATEGORIES } from './config'
import { initAnalytics, teardownAnalytics } from '../analytics/index'

/** @type {React.Context<import('./useConsent').ConsentContextValue | null>} */
export const ConsentContext = createContext(null)

/** Returns the default category state: essential=true, everything else=false. */
function buildDefaultCategories() {
  return Object.fromEntries(
    Object.values(CATEGORIES).map((cat) => [cat.id, cat.required ? true : false]),
  )
}

/**
 * Client-only consent bootstrap.
 * Must not run during SSR — `document` / `navigator` are unavailable and would
 * hydrate a clickable-looking banner that React later abandons as a dead node.
 */
function readClientConsentState() {
  const gpc = isGpcEnabled()
  const stored = getConsent()

  if (stored) {
    return {
      consent: stored.categories,
      hasDecided: true,
      gpcActive: stored.gpc,
      isPreferencesOpen: false,
      ready: true,
    }
  }

  if (gpc) {
    // GPC detected and no prior decision: auto-apply opt-out for non-essential categories.
    const categories = buildDefaultCategories()
    const record = {
      version: CONSENT_VERSION,
      timestamp: new Date().toISOString(),
      source: /** @type {'gpc'} */ ('gpc'),
      gpc: true,
      categories,
    }
    setConsent(record)
    logConsent(record)
    return {
      consent: categories,
      hasDecided: true,
      gpcActive: true,
      isPreferencesOpen: false,
      ready: true,
    }
  }

  return {
    consent: buildDefaultCategories(),
    hasDecided: false,
    gpcActive: false,
    isPreferencesOpen: false,
    ready: true,
  }
}

/**
 * Provides cookie consent state and actions to the entire component tree.
 *
 * Phase 2 seam: accepts an optional `region` prop for future geo-aware behaviour.
 * When absent, the strictest rule (opt-in for all non-essential) applies everywhere.
 *
 * @param {{ children: React.ReactNode, region?: string }} props
 */
export function ConsentProvider({ children, region: _region }) {
  // SSR + first paint: no banner. Client effect decides whether to show it.
  const [state, setState] = useState({
    consent: buildDefaultCategories(),
    hasDecided: true,
    gpcActive: false,
    isPreferencesOpen: false,
    ready: false,
  })

  useEffect(() => {
    setState(readClientConsentState())
  }, [])

  // Apply analytics on ready mount if consent was already stored.
  useEffect(() => {
    if (!state.ready) return
    if (state.consent.analytics) {
      initAnalytics()
    }
  }, [state.ready, state.consent.analytics])

  /** @param {object} categories @param {'banner'|'preferences'|'gpc'} source */
  const _persist = useCallback((categories, source) => {
    const gpc = isGpcEnabled()
    const record = {
      version: CONSENT_VERSION,
      timestamp: new Date().toISOString(),
      source,
      gpc,
      categories,
    }
    setConsent(record)
    logConsent(record)
    return record
  }, [])

  const acceptAll = useCallback(() => {
    const categories = Object.fromEntries(
      Object.values(CATEGORIES).map((cat) => [cat.id, true]),
    )
    _persist(categories, 'banner')
    setState((s) => ({
      ...s,
      consent: categories,
      hasDecided: true,
      isPreferencesOpen: false,
      ready: true,
    }))
    initAnalytics()
  }, [_persist])

  const rejectAll = useCallback(() => {
    const categories = buildDefaultCategories()
    setState((s) => {
      const hadAnalytics = s.consent.analytics
      _persist(categories, 'banner')
      if (hadAnalytics) {
        // Defer reload teardown so state can settle first
        queueMicrotask(() => teardownAnalytics())
      }
      return {
        ...s,
        consent: categories,
        hasDecided: true,
        isPreferencesOpen: false,
        ready: true,
      }
    })
  }, [_persist])

  /** @param {Record<string, boolean>} categoryPreferences */
  const save = useCallback(
    (categoryPreferences) => {
      const categories = { ...categoryPreferences, essential: true }
      setState((s) => {
        const hadAnalytics = s.consent.analytics
        _persist(categories, 'preferences')
        if (categories.analytics && !hadAnalytics) {
          initAnalytics()
        } else if (!categories.analytics && hadAnalytics) {
          queueMicrotask(() => teardownAnalytics())
        }
        return {
          ...s,
          consent: categories,
          hasDecided: true,
          isPreferencesOpen: false,
          ready: true,
        }
      })
    },
    [_persist],
  )

  const openPreferences = useCallback(() => {
    setState((s) => ({ ...s, isPreferencesOpen: true }))
  }, [])

  const closePreferences = useCallback(() => {
    setState((s) => ({ ...s, isPreferencesOpen: false }))
  }, [])

  return (
    <ConsentContext.Provider
      value={{
        consent: state.consent,
        hasDecided: state.hasDecided,
        gpcActive: state.gpcActive,
        isPreferencesOpen: state.isPreferencesOpen,
        ready: state.ready,
        acceptAll,
        rejectAll,
        save,
        openPreferences,
        closePreferences,
      }}
    >
      {children}
    </ConsentContext.Provider>
  )
}
