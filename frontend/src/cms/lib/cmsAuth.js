const TOKEN_KEY = 'bladefin_cms_token'
const SESSION_KEY = 'bladefin_cms_session_key'
const USER_KEY = 'bladefin_cms_user'

export function getCmsToken() {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(TOKEN_KEY)
}

export function getCmsSessionKey() {
  if (typeof window === 'undefined') return null
  return window.sessionStorage.getItem(SESSION_KEY)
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

export function setCmsTokenSession(token, user) {
  window.localStorage.setItem(TOKEN_KEY, token)
  if (user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  }
  window.sessionStorage.removeItem(SESSION_KEY)
}

export function setCmsApiKeySession(apiKey) {
  window.sessionStorage.setItem(SESSION_KEY, apiKey)
  window.localStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
}

export function clearCmsAuth() {
  window.localStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
  window.sessionStorage.removeItem(SESSION_KEY)
}
