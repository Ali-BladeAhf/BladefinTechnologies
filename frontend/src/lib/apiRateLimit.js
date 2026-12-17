/**
 * Lightweight in-memory rate limit for Next.js route handlers (per isolate).
 * Complements backend express-rate-limit; stops abuse of Vercel serverless mailers.
 */

const buckets = new Map()

function clientIp(request) {
  // Only platform-set headers are trustworthy. A client-supplied
  // X-Forwarded-For value can be rotated to skip the limiter.
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  const vercelIp = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
  if (vercelIp) return vercelIp
  const cf = request.headers.get('cf-connecting-ip')?.trim()
  if (cf) return cf
  return 'direct'
}

/**
 * @returns {{ ok: true } | { ok: false, retryAfterSec: number }}
 */
export function consumeRateLimit(request, {
  scope = 'api',
  limit = 10,
  windowMs = 60_000,
} = {}) {
  const key = `${scope}:${clientIp(request)}`
  const now = Date.now()
  let entry = buckets.get(key)

  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs }
  }

  entry.count += 1
  buckets.set(key, entry)

  if (buckets.size > 2000) {
    for (const [k, v] of buckets) {
      if (v.resetAt <= now) buckets.delete(k)
    }
  }

  if (entry.count > limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    }
  }

  return { ok: true }
}

export function rateLimitedResponse(retryAfterSec) {
  return Response.json(
    {
      ok: false,
      message: 'Too many requests. Please try again shortly.',
      retryAfter: retryAfterSec,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSec),
        'Cache-Control': 'no-store',
      },
    },
  )
}
