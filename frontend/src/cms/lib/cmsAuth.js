import {
  clearSessionTimers,
  markSessionStarted,
  persistSessionPolicy,
  touchSessionActivity,
} from './cmsSession'

const TOKEN_KEY = 'bladefin_cms_token'
const REFRESH_TOKEN_KEY = 'bladefin_cms_refresh_token'
const SESSION_KEY = 'bladefin_cms_session_key'
const USER_KEY = 'bladefin_cms_user'
/** Lightweight gate cookie for Next middleware (not the JWT). */
export const CMS_GATE_COOKIE = 'bladefin_cms_gate'

function gateCookieFlags() {
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? '; Secure'
      : ''
  return `Path=/; SameSite=Strict${secure}`
}

export function ensureCmsGateCookie() {
  if (typeof document === 'undefined') return
  document.cookie = `${CMS_GATE_COOKIE}=1; ${gateCookieFlags()}; Max-Age=${60 * 60 * 8}`
}

function clearCmsGateCookie() {
  if (typeof document === 'undefined') return
  document.cookie = `${CMS_GATE_COOKIE}=; ${gateCookieFlags()}; Max-Age=0`
}

export function getCmsToken() {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(TOKEN_KEY)
}

export function getCmsSessionKey() {
  if (typeof window === 'undefined') return null
  return window.sessionStorage.getItem(SESSION_KEY)
}

export function getCmsRefreshToken() {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function getCmsUser() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function isCmsAuthenticated() {
  return Boolean(getCmsToken() || getCmsSessionKey())
}

export function setCmsTokenSession(
  token,
  user,
  refreshToken = null,
  sessionMeta = null,
) {
  window.localStorage.setItem(TOKEN_KEY, token)
  if (refreshToken) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }
  if (user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  }
  window.sessionStorage.removeItem(SESSION_KEY)
  if (sessionMeta) {
    persistSessionPolicy(sessionMeta)
    markSessionStarted(sessionMeta.issuedAt || Date.now())
  } else {
    // Token refresh keeps absolute session start; only bump activity.
    touchSessionActivity()
    if (!window.localStorage.getItem('bladefin_cms_session_started_at')) {
      markSessionStarted(Date.now())
    }
  }
  ensureCmsGateCookie()
}

export function setCmsUser(user) {
  if (typeof window === 'undefined') return
  if (user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  } else {
    window.localStorage.removeItem(USER_KEY)
  }
}

export function setCmsApiKeySession(apiKey, user = null) {
  window.sessionStorage.setItem(SESSION_KEY, apiKey)
  window.localStorage.removeItem(TOKEN_KEY)
  if (user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  } else {
    window.localStorage.removeItem(USER_KEY)
  }
  ensureCmsGateCookie()
}

export function clearCmsAuth() {
  window.localStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(REFRESH_TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
  window.sessionStorage.removeItem(SESSION_KEY)
  clearSessionTimers()
  clearCmsGateCookie()
}

export function getCmsPermissions(user = getCmsUser()) {
  if (!user) return []
  if (Array.isArray(user.permissions)) return user.permissions
  return []
}

function permissionSatisfied(list, key) {
  if (list.includes(key)) return true
  if (String(key).endsWith('.read')) {
    const moduleKey = String(key).slice(0, -'.read'.length)
    return (
      list.includes(`${moduleKey}.write`) ||
      list.includes(`${moduleKey}.execute`)
    )
  }
  return false
}

export function cmsHasPermission(permission, user = getCmsUser()) {
  if (!permission) return true
  const list = getCmsPermissions(user)
  if (Array.isArray(permission)) {
    return permission.some((key) => permissionSatisfied(list, key))
  }
  return permissionSatisfied(list, permission)
}

export function cmsHasAnyPermission(permissions = [], user = getCmsUser()) {
  return permissions.some((key) => cmsHasPermission(key, user))
}

/** Nav/module access: any of read/write/execute on the module. */
export function cmsCanAccessModule(moduleKey, user = getCmsUser()) {
  if (!moduleKey) return true
  return ['read', 'write', 'execute'].some((action) =>
    cmsHasPermission(`${moduleKey}.${action}`, user),
  )
}
