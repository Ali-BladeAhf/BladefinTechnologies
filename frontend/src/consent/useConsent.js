import { useContext } from 'react'
import { ConsentContext } from './ConsentProvider'

/**
 * @typedef {Object} ConsentContextValue
 * @property {Record<string, boolean>} consent       - Current category preferences.
 * @property {boolean} hasDecided                    - Whether the visitor has made a choice.
 * @property {boolean} gpcActive                     - Whether GPC is being honored.
 * @property {boolean} isPreferencesOpen             - Whether the preferences dialog is open.
 * @property {boolean} ready                         - Client bootstrap finished (safe to show banner).
 * @property {() => void} acceptAll                  - Accept all categories.
 * @property {() => void} rejectAll                  - Reject all non-essential categories.
 * @property {(cats: Record<string, boolean>) => void} save - Save specific preferences.
 * @property {() => void} openPreferences            - Open the preferences dialog.
 * @property {() => void} closePreferences           - Close the preferences dialog.
 */

/**
 * Returns the consent context.
 * Must be called inside a component that is a descendant of <ConsentProvider>.
 *
 * @returns {ConsentContextValue}
 */
export function useConsent() {
  const ctx = useContext(ConsentContext)
  if (!ctx) {
    throw new Error('useConsent must be called inside <ConsentProvider>')
  }
  return ctx
}
