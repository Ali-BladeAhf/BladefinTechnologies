import nodemailer from 'nodemailer'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 30

/**
 * HTTPS mail bridge for the Railway API.
 * Railway blocks outbound Gmail SMTP; Vercel calls Gmail and returns quickly.
 *
 * Auth: header x-email-secret or JSON body.secret must match EMAIL_WEBHOOK_SECRET.
 */
function unauthorized() {
  return NextResponse.json({ ok: false, message: 'Unauthorized' }, { status: 401 })
}

export async function POST(request) {
  const secret = String(process.env.EMAIL_WEBHOOK_SECRET || '').trim()
  if (!secret) {
    return NextResponse.json(
      { ok: false, message: 'EMAIL_WEBHOOK_SECRET is not configured on Vercel' },
      { status: 503 },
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

  const user = String(process.env.SMTP_USER || '').trim()
  const pass = String(process.env.SMTP_PASS || '').trim()
  if (!user || !pass) {
    return NextResponse.json(
      { ok: false, message: 'SMTP_USER / SMTP_PASS are not configured on Vercel' },
      { status: 503 },
    )
  }

  const fromAddress =
    String(process.env.SMTP_FROM || user).trim() || user
  const fromName =
    String(body?.fromName || process.env.SMTP_FROM_NAME || 'Bladefin Technologies').trim()

  const host = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim()
  const port = Number(process.env.SMTP_PORT || 465)
  const secure =
    process.env.SMTP_SECURE != null
      ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
      : port === 465

  const started = Date.now()
  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 12_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      tls: { minVersion: 'TLSv1.2', servername: host },
    })

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to,
      cc: body?.cc || undefined,
      subject,
      text: body?.text || undefined,
      html: body?.html || undefined,
      replyTo: body?.replyTo || fromAddress,
    })

    try {
      transporter.close()
    } catch {
      // ignore
    }

    return NextResponse.json({
      ok: true,
      messageId: info.messageId || null,
      ms: Date.now() - started,
    })
  } catch (err) {
    console.error('[send-email]', err?.message || err)
    return NextResponse.json(
      {
        ok: false,
        message: err?.message || 'Failed to send email',
        ms: Date.now() - started,
      },
      { status: 502 },
    )
  }
}
