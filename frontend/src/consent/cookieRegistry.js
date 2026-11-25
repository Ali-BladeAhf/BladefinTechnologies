import { CONSENT_COOKIE_NAME } from './config'

/**
 * @typedef {Object} CookieEntry
 * @property {string} id          - Unique identifier for this entry.
 * @property {string} name        - Cookie name as it appears in the browser (may be a pattern label).
 * @property {string} provider    - Company or service that sets the cookie.
 * @property {'essential'|'analytics'|'marketing'} category
 * @property {string} purpose     - Plain-language description of what the cookie does.
 * @property {string} duration    - Human-readable lifetime.
 * @property {'first'|'third'} party
 * @property {string[]} patterns  - Name prefixes used to identify and remove cookies on withdrawal.
 */

/** Analytics cookies are only included in the registry when an ID is configured. */
const HAS_ANALYTICS_ID = Boolean(process.env.NEXT_PUBLIC_ANALYTICS_ID)

/** @type {CookieEntry[]} */
const STATIC_REGISTRY = [
  {
    id: CONSENT_COOKIE_NAME,
    name: CONSENT_COOKIE_NAME,
    provider: 'Bladefin Technologies',
    category: 'essential',
    purpose: 'Stores your cookie consent preferences.',
    duration: '180 days',
    party: 'first',
    patterns: [CONSENT_COOKIE_NAME],
  },
  // Analytics entries — included only when NEXT_PUBLIC_ANALYTICS_ID is set.
  ...(HAS_ANALYTICS_ID
    ? [
        {
          id: '_ga',
          name: '_ga',
          provider: 'Google Analytics', // TODO: update when provider is confirmed
          category: 'analytics',
          purpose:
            'Distinguishes unique users by assigning a randomly generated number as a client identifier.',
          duration: '2 years',
          party: 'first',
          patterns: ['_ga'],
        },
        {
          id: '_ga_measurement',
          name: '_ga_*',
          provider: 'Google Analytics', // TODO: update when provider is confirmed
          category: 'analytics',
          purpose: 'Persists session state and measures session-level metrics.',
          duration: '2 years',
          party: 'first',
          patterns: ['_ga_'],
        },
      ]
    : []),
]

/**
 * Returns the full cookie registry.
 *
 * Phase 2 seam: replace body with a CMS fetch and use STATIC_REGISTRY as fallback:
 *   try {
 *     const res = await fetch('/api/cookies');
 *     if (res.ok) return res.json();
 *   } catch {}
 *   return STATIC_REGISTRY;
 *
 * @returns {Promise<CookieEntry[]>}
 */
export async function getCookieRegistry() {
  return STATIC_REGISTRY
}

/**
 * Synchronous registry access for components that cannot use async (e.g. PreferencesDialog).
 * @returns {CookieEntry[]}
 */
export function getCookieRegistrySync() {
  return STATIC_REGISTRY
}
