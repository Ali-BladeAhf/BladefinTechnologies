/**
 * Helpers for public home sections consuming CMS-managed copy.
 */

export function resolveCopy(template, vars = {}) {
  if (!template) return ''
  return String(template).replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] != null ? String(vars[key]) : ''
  )
}
