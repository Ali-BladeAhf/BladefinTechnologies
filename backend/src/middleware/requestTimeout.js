/**
 * Abort slow handlers so hung DB / SMTP work cannot pin workers (DoS).
 */
export function requestTimeout(ms = 30_000) {
  return (req, res, next) => {
    if (req.method === 'OPTIONS') return next()

    const path = String(req.originalUrl || req.path || '')
    const timeoutMs =
      req.method === 'POST' && path.startsWith('/api/mailbox/sync')
        ? Math.max(ms, 90_000)
        : req.method === 'POST' && path.startsWith('/api/applications')
          ? Math.max(ms, 60_000)
          : ms

    const timer = setTimeout(() => {
      if (res.headersSent) return
      res.status(503).json({
        success: false,
        message: 'Request timed out. Please try again.',
      })
    }, timeoutMs)

    const clear = () => clearTimeout(timer)
    res.on('finish', clear)
    res.on('close', clear)
    next()
  }
}
