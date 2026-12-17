/**
 * Short-lived Cache-Control for anonymous public GETs.
 * Authenticated / CMS clients always get no-store.
 */

export function publicCache(maxAgeSec = 30) {
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()

    const hasAuth =
      Boolean(req.headers.authorization) || Boolean(req.headers['x-cms-key'])

    if (hasAuth || req.user) {
      res.setHeader('Cache-Control', 'private, no-store')
    } else {
      res.setHeader(
        'Cache-Control',
        `public, max-age=${maxAgeSec}, stale-while-revalidate=${maxAgeSec * 2}`,
      )
    }
    next()
  }
}

export function noStore(_req, res, next) {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate')
  res.setHeader('Pragma', 'no-cache')
  next()
}
