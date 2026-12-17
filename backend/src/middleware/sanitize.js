/**
 * Strip MongoDB operator injection from req.body / query / params.
 * Keys starting with `$` or containing `.` are removed recursively.
 */

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue)
  }
  if (!isPlainObject(value)) return value

  const out = {}
  for (const [key, child] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.')) continue
    out[key] = sanitizeValue(child)
  }
  return out
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body)
  }
  if (req.query && typeof req.query === 'object') {
    const cleaned = sanitizeValue(req.query)
    for (const key of Object.keys(req.query)) {
      if (!(key in cleaned)) delete req.query[key]
    }
    Object.assign(req.query, cleaned)
  }
  if (req.params && typeof req.params === 'object') {
    const cleaned = sanitizeValue(req.params)
    for (const key of Object.keys(req.params)) {
      if (!(key in cleaned)) delete req.params[key]
    }
    Object.assign(req.params, cleaned)
  }
  next()
}
