import { NextResponse } from 'next/server'
import { sendSmtpMail } from '../../../../lib/serverSmtp'

export const runtime = 'nodejs'
export const maxDuration = 30

function getApiBase() {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://localhost:5000/api'
  ).replace(/\/$/, '')
}

/**
 * Authenticated staff-invite mailer.
 * Verifies the CMS JWT against Railway /auth/me, then sends Gmail SMTP from
 * this Next.js host (Vercel). Railway cannot open smtp.gmail.com.
 */
export async function POST(request) {
  const auth = String(request.headers.get('authorization') || '').trim()
  if (!auth.toLowerCase().startsWith('bearer ')) {
    return NextResponse.json(
      { ok: false, message: 'Sign in required to send invite email.' },
      { status: 401 },
    )
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid JSON' }, { status: 400 })
  }

  const to = String(body?.to || '').trim()
  const subject = String(body?.subject || '').trim()
  if (!to || !subject) {
    return NextResponse.json(
      { ok: false, message: 'to and subject are required' },
      { status: 400 },
    )
  }

  try {
    const meRes = await fetch(`${getApiBase()}/auth/me`, {
      headers: { Authorization: auth },
      cache: 'no-store',
    })
    if (!meRes.ok) {
      return NextResponse.json(
        { ok: false, message: 'Session expired. Sign in again.' },
        { status: 401 },
      )
    }
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message: err?.message || 'Could not verify CMS session.',
      },
      { status: 502 },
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
    console.error('[send-staff-invite]', err?.message || err)
    return NextResponse.json(
      {
        ok: false,
        message: err?.message || 'Failed to send activation email',
      },
      { status: err?.status || 502 },
    )
  }
}
