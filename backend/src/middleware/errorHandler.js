export function notFound(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  const parseFailed =
    err?.type === 'entity.parse.failed' ||
    err?.type === 'entity.too.large' ||
    (err instanceof SyntaxError && Number(err.status) === 400)
  const status = parseFailed
    ? 400
    : err.statusCode || err.status || 500

  // Client errors (413, 400, CORS) must not dump stacks — log floods are a DoS vector.
  if (status >= 500) {
    console.error(err)
  }
  const message =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error'

  res.status(status).json({
    success: false,
    message,
    ...(err.errors ? { errors: err.errors } : {}),
  })
}
