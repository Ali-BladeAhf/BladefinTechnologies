import path from 'path'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import compression from 'compression'
import env from './config/env.js'
import { isAllowedCorsOrigin } from './config/corsOrigins.js'
import apiRoutes from './routes/index.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { sanitizeRequest } from './middleware/sanitize.js'
import { globalApiLimiter } from './middleware/rateLimit.js'
import { requestTimeout } from './middleware/requestTimeout.js'
import { ensureReady } from './boot.js'
import {
  allowUploadEmbedding,
  serveStoredUpload,
  usesRemoteStore,
} from './services/objectStore.js'

const app = express()

// Trust the platform proxy only in production (Vercel).
// In local/direct mode, honoring X-Forwarded-For lets a client pick a new IP
// and skip the rate limiter.
const trustProxyHops = process.env.TRUST_PROXY_HOPS
app.set(
  'trust proxy',
  trustProxyHops != null && trustProxyHops !== ''
    ? Number(trustProxyHops)
    : env.nodeEnv === 'production'
      ? 1
      : false,
)

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedCorsOrigin(origin)) return callback(null, true)
      return callback(new Error(`CORS blocked for origin: ${origin}`))
    },
    credentials: true,
  }),
)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  }),
)
app.use(compression({ threshold: 1024 }))
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'))
app.use((req, res, next) => {
  const type = String(req.headers['content-type'] || '')
  if (type.includes('multipart/form-data')) return next()
  return express.json({ limit: '1mb' })(req, res, next)
})
app.use(express.urlencoded({ extended: true, limit: '1mb' }))
app.use(sanitizeRequest)
app.use(requestTimeout(env.requestTimeoutMs))

// Health stays outside the limiter so monitoring still works during a flood.
app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.json({
    success: true,
    message: 'Bladefin CMS API is running',
    environment: process.env.APP_ENV || env.nodeEnv,
  })
})

app.use(async (req, res, next) => {
  if (req.path === '/api/health') return next()
  try {
    await ensureReady()
    next()
  } catch (err) {
    next(err)
  }
})

app.use(`/${env.uploadDir}`, allowUploadEmbedding)

if (usesRemoteStore()) {
  app.use(`/${env.uploadDir}`, serveStoredUpload)
} else {
  app.use(
    `/${env.uploadDir}`,
    express.static(path.resolve(process.cwd(), env.uploadDir), {
      maxAge: env.nodeEnv === 'production' ? '1d' : 0,
      fallthrough: true,
      setHeaders(res) {
        res.setHeader('Content-Disposition', 'inline')
        res.removeHeader('X-Frame-Options')
      },
    }),
  )
}

app.use('/api', globalApiLimiter, apiRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
