import { CONSENT_COOKIE_NAME, CONSENT_MAX_AGE, CONSENT_LIFETIME_MS, CONSENT_VERSION } from './config'

/**
 * @typedef {Object} ConsentRecord
 * @property {string} version      - Policy version at time of save.
 * @property {string} timestamp    - ISO-8601 timestamp of when consent was given.
 * @property {'banner'|'preferences'|'gpc'} source - What triggered the save.
 * @property {boolean} gpc         - Whether Global Privacy Control was active at save time.
 * @property {{ essential: boolean, analytics: boolean, marketing: boolean }} categories
 */

/** In-memory fallback when cookies are blocked (private mode, etc.). */
let _memoryStore = /** @type {ConsentRecord | null} */ (null)

/**
 * Writes the consent record to the first-party `bf_consent` cookie.
 * Falls back to in-memory storage on failure without throwing.
 *
 * Cookie format: URL-encoded JSON.
 * Attributes: Path=/ ; Max-Age=15552000 ; SameSite=Lax ; Secure (on HTTPS).
 *
 * @param {ConsentRecord} record
 * @returns {boolean} true if persisted to cookie, false if memory-only.
 */
export function setConsent(record) {
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    const encoded = encodeURIComponent(JSON.stringify(record))
    document.cookie =
      `${CONSENT_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`
    _memoryStore = record
    return true
  } catch {
    _memoryStore = record
    return false
  }
}

/**
 * Reads and validates the stored consent record.
 * Returns null (treat as "no decision") when:
 *   - No cookie exists
 *   - JSON is malformed or tampered
 *   - version does not match CONSENT_VERSION (re-prompt)
 *   - Record is older than 180 days (re-prompt)
 *
 * @returns {ConsentRecord | null}
 */
export function getConsent() {
  try {
    const raw = _readRawCookie(CONSENT_COOKIE_NAME)
    const record = raw
      ? /** @type {ConsentRecord} */ (JSON.parse(decodeURIComponent(raw)))
      : _memoryStore

    if (!record || !_isValidRecord(record)) return null
    if (record.version !== CONSENT_VERSION) return null
    if (Date.now() - new Date(record.timestamp).getTime() > CONSENT_LIFETIME_MS) return null

    return record
  } catch {
    return null
  }
}

/**
 * Deletes the consent cookie and clears the memory store.
 * Used when resetting for testing or when consent is fully revoked.
 */
export function clearConsent() {
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${CONSENT_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure}`
  } catch {
    // ignore — memory store will be cleared regardless
  }
  _memoryStore = null
}

// ─── helpers ────────────────────────────────────────────────────────────────

/**
 * Reads a raw cookie value by name from document.cookie.
 * @param {string} name
 * @returns {string | null}
 */
function _readRawCookie(name) {
  const prefix = `${name}=`
  for (const c of document.cookie.split(';')) {
    const trimmed = c.trim()
    if (trimmed.startsWith(prefix)) return trimmed.slice(prefix.length)
  }
  return null
}

/**
 * Validates the structural shape of a parsed record.
 * Does not check version or expiry — callers do that.
 * @param {unknown} obj
 * @returns {obj is ConsentRecord}
 */
function _isValidRecord(obj) {
  if (!obj || typeof obj !== 'object') return false
  const r = /** @type {any} */ (obj)
  return (
    typeof r.version === 'string' &&
    typeof r.timestamp === 'string' &&
    typeof r.gpc === 'boolean' &&
    r.categories !== null &&
    typeof r.categories === 'object' &&
    typeof r.categories.essential === 'boolean' &&
    typeof r.categories.analytics === 'boolean' &&
    typeof r.categories.marketing === 'boolean'
  )
}
