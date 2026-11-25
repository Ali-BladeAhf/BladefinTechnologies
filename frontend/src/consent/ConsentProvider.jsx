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
    Object.values(CATEGORIES).map((cat) => [cat.id, cat.required ? true : false])
  )
}

/**
 * Synchronously computes the initial state before the first render.
 * Reads the stored cookie so returning visitors never see a flash of the banner.
 */
function initState() {
  const gpc = isGpcEnabled()
  const stored = getConsent()

  if (stored) {
    return {
      consent: stored.categories,
      hasDecided: true,
      gpcActive: stored.gpc,
      isPreferencesOpen: false,
    }
  }

  if (gpc) {
    // GPC detected and no prior decision: auto-apply opt-out for non-essential categories.
    const categories = buildDefaultCategories() // essential=true, rest=false
    const record = {
      version: CONSENT_VERSION,
      timestamp: new Date().toISOString(),
      source: /** @type {'gpc'} */ ('gpc'),
      gpc: true,
      categories,
    }
    setConsent(record)
    logConsent(record)
    return { consent: categories, hasDecided: true, gpcActive: true, isPreferencesOpen: false }
  }

  // No stored decision, no GPC — show the banner.
  return {
    consent: buildDefaultCategories(),
    hasDecided: false,
    gpcActive: false,
    isPreferencesOpen: false,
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
  const [state, setState] = useState(initState)

  // Apply analytics on initial mount if consent was already stored.
  useEffect(() => {
    if (state.consent.analytics) {
      initAnalytics()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
      Object.values(CATEGORIES).map((cat) => [cat.id, true])
    )
    _persist(categories, 'banner')
    setState((s) => ({ ...s, consent: categories, hasDecided: true, isPreferencesOpen: false }))
    initAnalytics()
  }, [_persist])

  const rejectAll = useCallback(() => {
    const categories = buildDefaultCategories()
    const hadAnalytics = state.consent.analytics
    _persist(categories, 'banner')
    setState((s) => ({ ...s, consent: categories, hasDecided: true, isPreferencesOpen: false }))
    if (hadAnalytics) teardownAnalytics()
  }, [_persist, state.consent.analytics])

  /** @param {Record<string, boolean>} categoryPreferences */
  const save = useCallback(
    (categoryPreferences) => {
      const categories = { ...categoryPreferences, essential: true } // essential always on
      const hadAnalytics = state.consent.analytics
      _persist(categories, 'preferences')
      setState((s) => ({ ...s, consent: categories, hasDecided: true, isPreferencesOpen: false }))
      if (categories.analytics && !hadAnalytics) {
        initAnalytics()
      } else if (!categories.analytics && hadAnalytics) {
        teardownAnalytics()
      }
    },
    [_persist, state.consent.analytics]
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
