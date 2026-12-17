/**
 * In-memory login / OTP failure lockout (per process).
 * Suitable for single-instance and Docker; pairs with IP rate limits.
 */

const store = new Map()

function keyFor(scope, identity) {
  return `${scope}:${String(identity || '').toLowerCase().trim()}`
}

function pruneExpired(now = Date.now()) {
  if (store.size < 500) return
  for (const [key, entry] of store) {
    if (entry.lockUntil && entry.lockUntil <= now) store.delete(key)
    else if (!entry.lockUntil && entry.windowStartedAt + 60 * 60 * 1000 < now) {
      store.delete(key)
    }
  }
}

/**
 * @returns {{ locked: boolean, retryAfterSec: number, remainingAttempts: number }}
 */
export function getLockoutStatus(scope, identity, { maxAttempts = 5, windowMs = 15 * 60 * 1000 } = {}) {
  pruneExpired()
  const key = keyFor(scope, identity)
  const entry = store.get(key)
  const now = Date.now()

  if (!entry) {
    return { locked: false, retryAfterSec: 0, remainingAttempts: maxAttempts }
  }

  if (entry.lockUntil && entry.lockUntil > now) {
    return {
      locked: true,
      retryAfterSec: Math.ceil((entry.lockUntil - now) / 1000),
      remainingAttempts: 0,
    }
  }

  if (entry.lockUntil && entry.lockUntil <= now) {
    store.delete(key)
    return { locked: false, retryAfterSec: 0, remainingAttempts: maxAttempts }
  }

  return {
    locked: false,
    retryAfterSec: 0,
    remainingAttempts: Math.max(0, maxAttempts - (entry.failures || 0)),
  }
}

export function recordAuthFailure(
  scope,
  identity,
  {
    maxAttempts = 5,
    lockMs = 15 * 60 * 1000,
    windowMs = 30 * 60 * 1000,
  } = {},
) {
  pruneExpired()
  const key = keyFor(scope, identity)
  const now = Date.now()
  let entry = store.get(key)

  if (!entry || (entry.windowStartedAt && now - entry.windowStartedAt > windowMs)) {
    entry = { failures: 0, windowStartedAt: now, lockUntil: 0 }
  }

  entry.failures += 1
  if (entry.failures >= maxAttempts) {
    entry.lockUntil = now + lockMs
  }
  store.set(key, entry)

  return getLockoutStatus(scope, identity, { maxAttempts, lockMs })
}

export function clearAuthFailures(scope, identity) {
  store.delete(keyFor(scope, identity))
}
