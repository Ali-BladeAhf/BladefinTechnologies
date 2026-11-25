/**
 * Detects whether the browser has signaled Global Privacy Control.
 * See https://globalprivacycontrol.org/
 *
 * navigator.globalPrivacyControl is a boolean property introduced by GPC-supporting browsers
 * (e.g. Brave, Firefox with the extension). It is not present in browsers that have not
 * implemented the signal, so we guard against TypeError.
 *
 * Phase 2 seam: the backend should additionally check the `Sec-GPC: 1` request header.
 *
 * @returns {boolean}
 */
export function isGpcEnabled() {
  try {
    return navigator.globalPrivacyControl === true
  } catch {
    return false
  }
}
