import { NextResponse } from 'next/server'
import { sendSmtpMail } from '../../../../lib/serverSmtp'
import {
  consumeRateLimit,
  rateLimitedResponse,
} from '../../../../lib/apiRateLimit'

export const runtime = 'nodejs'
export const maxDuration = 30

/**
 * Optional shared-secret webhook mailer.
 * Prefer /api/cms/send-staff-invite from the CMS UI (JWT auth).
 */
function unauthorized() {
  return NextResponse.json({ ok: false, message: 'Unauthorized' }, { status: 401 })
}

export async function POST(request) {
  const limited = consumeRateLimit(request, {
    scope: 'internal-email',
    limit: 20,
    windowMs: 15 * 60 * 1000,
  })
  if (!limited.ok) return rateLimitedResponse(limited.retryAfterSec)

  const secret = String(process.env.EMAIL_WEBHOOK_SECRET || '').trim()
  if (!secret) {
    return NextResponse.json(
      { ok: false, message: 'EMAIL_WEBHOOK_SECRET is not configured on Vercel' },
      { status: 503 },
    )
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > 100_000) {
    return NextResponse.json(
      { ok: false, message: 'Payload too large.' },
      { status: 413 },
    )
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid JSON' }, { status: 400 })
  }

  const headerSecret = String(request.headers.get('x-email-secret') || '').trim()
  const provided = headerSecret || String(body?.secret || '').trim()
  if (provided !== secret) return unauthorized()

  const to = String(body?.to || '').trim()
  const subject = String(body?.subject || '').trim()
  if (!to || !subject) {
    return NextResponse.json(
      { ok: false, message: 'to and subject are required' },
      { status: 400 },
    )
  }

  try {
    const info = await sendSmtpMail({
      to,
      cc: body?.cc,
      subject,
      text: body?.text,
      html: body?.html,
      replyTo: body?.replyTo,
      fromName: body?.fromName,
    })
    return NextResponse.json({ ok: true, ...info })
  } catch (err) {
    console.error('[send-email]', err?.message || err)
    return NextResponse.json(
      {
        ok: false,
        message: err?.message || 'Failed to send email',
      },
      { status: err?.status || 502 },
    )
  }
}
