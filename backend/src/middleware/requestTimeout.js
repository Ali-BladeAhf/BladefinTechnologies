/**
 * Abort slow handlers so hung DB / SMTP work cannot pin workers (DoS).
 */
export function requestTimeout(ms = 30_000) {
  return (req, res, next) => {
    if (req.method === 'OPTIONS') return next()

    const timer = setTimeout(() => {
      if (res.headersSent) return
      res.status(503).json({
        success: false,
        message: 'Request timed out. Please try again.',
      })
    }, ms)

    const clear = () => clearTimeout(timer)
    res.on('finish', clear)
    res.on('close', clear)
    next()
  }
}
