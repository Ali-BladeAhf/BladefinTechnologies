/**
 * Browser-side submit throttle for public forms (contact / careers).
 * Reduces accidental double-posts and naive scripted spam before the API.
 */

const lastSubmitByKey = new Map()

export function canSubmitForm(key, cooldownMs = 4000) {
  const id = String(key || 'form')
  const now = Date.now()
  const last = lastSubmitByKey.get(id) || 0
  if (now - last < cooldownMs) {
    return {
      ok: false,
      waitMs: cooldownMs - (now - last),
      message: 'Please wait a moment before submitting again.',
    }
  }
  lastSubmitByKey.set(id, now)
  return { ok: true, waitMs: 0, message: '' }
}
