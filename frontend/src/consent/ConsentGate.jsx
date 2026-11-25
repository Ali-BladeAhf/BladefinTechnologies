'use client'

import { useConsent } from './useConsent'

/**
 * Renders `children` only when consent for the given `category` has been granted.
 * Otherwise renders `fallback`, or a default placeholder with a "Manage preferences" button.
 *
 * Usage:
 *   <ConsentGate category="analytics">
 *     <AnalyticsDashboard />
 *   </ConsentGate>
 *
 *   <ConsentGate category="marketing" fallback={<p>Accept marketing cookies to view ads.</p>}>
 *     <AdBanner />
 *   </ConsentGate>
 *
 * @param {{
 *   category: string,
 *   children: React.ReactNode,
 *   fallback?: React.ReactNode,
 * }} props
 */
export function ConsentGate({ category, children, fallback }) {
  const { consent, openPreferences } = useConsent()

  if (consent[category]) return <>{children}</>

  if (fallback !== undefined) return <>{fallback}</>

  return (
    <div className="consent-gate" role="region" aria-label={`${category} content blocked`}>
      <p className="consent-gate__message">
        Accept <strong>{category}</strong> cookies to view this content.
      </p>
      <button type="button" className="consent-gate__btn" onClick={openPreferences}>
        Manage cookie preferences
      </button>
    </div>
  )
}
