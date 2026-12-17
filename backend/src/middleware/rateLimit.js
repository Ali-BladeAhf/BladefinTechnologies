import { rateLimit, ipKeyGenerator } from 'express-rate-limit'
import env from '../config/env.js'

function clientKey(req) {
  // req.ip already honors `trust proxy`. Do not read X-Forwarded-For here —
  // clients can spoof that header and skip the limiter.
  const raw = req.ip || req.socket?.remoteAddress || 'unknown'
  return ipKeyGenerator(raw)
}

const common = {
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientKey,
  handler(req, res) {
    const retryAfter = res.getHeader('Retry-After')
    res.status(429).json({
      success: false,
      message: 'Too many requests. Please slow down and try again shortly.',
      ...(retryAfter ? { retryAfter: Number(retryAfter) } : {}),
    })
  },
}

/** Broad API shield — all /api traffic. */
export const globalApiLimiter = rateLimit({
  ...common,
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.globalMax,
})

/** Auth endpoints (login, OTP, refresh, password flows). */
export const authLimiter = rateLimit({
  ...common,
  windowMs: env.rateLimit.authWindowMs,
  max: env.rateLimit.authMax,
  skipSuccessfulRequests: false,
})

/** Public form posts (contact leads, career applications). */
export const formLimiter = rateLimit({
  ...common,
  windowMs: env.rateLimit.formWindowMs,
  max: env.rateLimit.formMax,
})

/** Expensive CMS mailbox sync / compose. */
export const heavyCmsLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  max: env.rateLimit.heavyMax,
})
