/**
 * Client-side form checks that surface as toasts (never native browser bubbles).
 * Prefer pairing with form `noValidate`.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value) {
  return EMAIL_RE.test(String(value || '').trim())
}

/**
 * @param {ReturnType<typeof import('../components/toast/ToastProvider').useToast>} toast
 * @param {Array<{ ok: boolean, message: string }>} checks
 * @returns {boolean} true when all checks pass
 */
export function toastIfInvalid(toast, checks) {
  for (const check of checks) {
    if (!check.ok) {
      toast?.error?.(check.message)
      return false
    }
  }
  return true
}
