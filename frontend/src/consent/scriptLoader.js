/** Tracks scripts that have already been injected so they are never loaded twice. */
const _loaded = new Set()

/**
 * Loads an external script exactly once, gated on explicit consent.
 *
 * Returns immediately (without loading) if:
 *   - `consentGranted` is false or undefined
 *   - The script has already been loaded in this session
 *
 * @param {string} src - The script URL.
 * @param {Record<string, string>} [attrs] - Additional attributes, e.g. `{ async: '', defer: '' }`.
 * @param {boolean} [consentGranted] - Must be `true` to allow loading.
 * @returns {Promise<void>}
 */
export function loadScriptOnce(src, attrs = {}, consentGranted = false) {
  if (!consentGranted || _loaded.has(src)) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v)
    }
    el.onload = () => {
      _loaded.add(src)
      resolve()
    }
    el.onerror = () => reject(new Error(`Failed to load script: ${src}`))
    document.head.appendChild(el)
  })
}
