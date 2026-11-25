/**
 * Consent system configuration.
 *
 * CONSENT_VERSION is the single source of truth for policy version.
 * Bump it to re-prompt every returning visitor (Phase 2: derive from CMS).
 */

/** @type {string} Bump to force re-consent on all returning visitors. */
export const CONSENT_VERSION = '2026-11-20'

/** Name of the first-party consent cookie. Must stay stable for Phase 2 server reads. */
export const CONSENT_COOKIE_NAME = 'bf_consent'

/** Cookie Max-Age in seconds (180 days). */
export const CONSENT_MAX_AGE = 15_552_000

/** Cookie lifetime in milliseconds used for the client-side expiry check. */
export const CONSENT_LIFETIME_MS = 180 * 24 * 60 * 60 * 1000

/**
 * Cookie category definitions.
 * Add new categories here; the banner, dialog and cookie table update automatically.
 * Set `hidden: true` to register a category in types/registry without showing UI yet.
 *
 * @type {Record<string, {
 *   id: string,
 *   label: string,
 *   description: string,
 *   required: boolean,
 *   hidden: boolean,
 * }>}
 */
export const CATEGORIES = {
  essential: {
    id: 'essential',
    label: 'Essential',
    description:
      'Required for the website to function correctly. These cookies cannot be switched off.',
    required: true,
    hidden: false,
  },
  analytics: {
    id: 'analytics',
    label: 'Analytics',
    description:
      'Help us understand how visitors use the site so we can improve it. No personally identifiable information is collected.',
    required: false,
    hidden: false,
  },
  /**
   * Marketing: UI not built yet.
   * Registry entries, types and config are ready — add PreferencesDialog UI when needed.
   */
  marketing: {
    id: 'marketing',
    label: 'Marketing',
    description:
      'Used to deliver relevant advertising and to track campaign performance across sites.',
    required: false,
    hidden: true,
  },
}
