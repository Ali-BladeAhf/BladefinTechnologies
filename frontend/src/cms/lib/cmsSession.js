/**
 * CMS session security policy (client clocks).
 * Access JWT: 15m | Refresh: 7d | Idle: 15m | Absolute: 8h | Warning: 2m
 */

export const CMS_SESSION_POLICY = {
  accessExpiresInMs: 15 * 60 * 1000,
  refreshExpiresInMs: 7 * 24 * 60 * 60 * 1000,
  idleTimeoutMs: 15 * 60 * 1000,
  absoluteTimeoutMs: 8 * 60 * 60 * 1000,
  warningMs: 2 * 60 * 1000,
  reauthWindowMs: 5 * 60 * 1000,
}

const STARTED_KEY = 'bladefin_cms_session_started_at'
const ACTIVITY_KEY = 'bladefin_cms_last_activity_at'
const REAUTH_KEY = 'bladefin_cms_reauth_until'
const POLICY_KEY = 'bladefin_cms_session_policy'

export function getStoredSessionPolicy() {
  if (typeof window === 'undefined') return { ...CMS_SESSION_POLICY }
  try {
    const raw = window.localStorage.getItem(POLICY_KEY)
    if (!raw) return { ...CMS_SESSION_POLICY }
    return { ...CMS_SESSION_POLICY, ...JSON.parse(raw) }
  } catch {
    return { ...CMS_SESSION_POLICY }
  }
}

export function persistSessionPolicy(session) {
  if (typeof window === 'undefined' || !session) return
  const next = {
    ...CMS_SESSION_POLICY,
    accessExpiresInMs:
      session.accessExpiresInMs || CMS_SESSION_POLICY.accessExpiresInMs,
    refreshExpiresInMs:
      session.refreshExpiresInMs || CMS_SESSION_POLICY.refreshExpiresInMs,
    idleTimeoutMs: session.idleTimeoutMs || CMS_SESSION_POLICY.idleTimeoutMs,
    absoluteTimeoutMs:
      session.absoluteTimeoutMs || CMS_SESSION_POLICY.absoluteTimeoutMs,
    warningMs: session.warningMs || CMS_SESSION_POLICY.warningMs,
    reauthWindowMs:
      session.reauthWindowMs || CMS_SESSION_POLICY.reauthWindowMs,
  }
  window.localStorage.setItem(POLICY_KEY, JSON.stringify(next))
}

export function markSessionStarted(issuedAt = Date.now()) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STARTED_KEY, String(issuedAt))
  window.localStorage.setItem(ACTIVITY_KEY, String(issuedAt))
}

let lastTouchWriteAt = 0

/** Throttled so mousemove does not hammer localStorage every frame. */
export function touchSessionActivity(at = Date.now()) {
  if (typeof window === 'undefined') return
  if (at - lastTouchWriteAt < 1000) return
  lastTouchWriteAt = at
  window.localStorage.setItem(ACTIVITY_KEY, String(at))
}

export function getSessionStartedAt() {
  if (typeof window === 'undefined') return 0
  return Number(window.localStorage.getItem(STARTED_KEY) || 0)
}

export function getLastActivityAt() {
  if (typeof window === 'undefined') return 0
  return Number(window.localStorage.getItem(ACTIVITY_KEY) || 0)
}

export function clearSessionTimers() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STARTED_KEY)
  window.localStorage.removeItem(ACTIVITY_KEY)
  window.localStorage.removeItem(REAUTH_KEY)
  window.localStorage.removeItem(POLICY_KEY)
}

export function setReauthUntil(expiresAt) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(REAUTH_KEY, String(expiresAt))
}

export function getReauthUntil() {
  if (typeof window === 'undefined') return 0
  return Number(window.localStorage.getItem(REAUTH_KEY) || 0)
}

export function hasFreshReauth(now = Date.now()) {
  return getReauthUntil() > now
}

export function evaluateSession(now = Date.now()) {
  const policy = getStoredSessionPolicy()
  const startedAt = getSessionStartedAt()
  const lastActivityAt = getLastActivityAt() || startedAt

  if (!startedAt) {
    return {
      ok: false,
      reason: 'missing',
      policy,
      msUntilIdleExpiry: 0,
      msUntilAbsoluteExpiry: 0,
      shouldWarn: false,
    }
  }

  const idleExpiry = lastActivityAt + policy.idleTimeoutMs
  const absoluteExpiry = startedAt + policy.absoluteTimeoutMs
  const msUntilIdleExpiry = idleExpiry - now
  const msUntilAbsoluteExpiry = absoluteExpiry - now
  const msUntilExpiry = Math.min(msUntilIdleExpiry, msUntilAbsoluteExpiry)

  if (msUntilAbsoluteExpiry <= 0) {
    return {
      ok: false,
      reason: 'absolute',
      policy,
      msUntilIdleExpiry,
      msUntilAbsoluteExpiry,
      shouldWarn: false,
    }
  }

  if (msUntilIdleExpiry <= 0) {
    return {
      ok: false,
      reason: 'idle',
      policy,
      msUntilIdleExpiry,
      msUntilAbsoluteExpiry,
      shouldWarn: false,
    }
  }

  return {
    ok: true,
    reason: null,
    policy,
    msUntilIdleExpiry,
    msUntilAbsoluteExpiry,
    msUntilExpiry,
    shouldWarn: msUntilExpiry <= policy.warningMs,
  }
}
