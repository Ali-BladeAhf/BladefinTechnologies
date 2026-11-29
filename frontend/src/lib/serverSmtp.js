import nodemailer from 'nodemailer'

/**
 * Shared nodemailer send for Next.js route handlers (Vercel / local).
 * Railway blocks Gmail SMTP; the CMS frontend host sends staff OTPs instead.
 */
export async function sendSmtpMail({
  to,
  cc,
  subject,
  text,
  html,
  replyTo,
  fromName,
}) {
  const user = String(process.env.SMTP_USER || '').trim()
  const pass = String(process.env.SMTP_PASS || '').trim()
  if (!user || !pass) {
    const err = new Error(
      'SMTP_USER / SMTP_PASS are not configured on the frontend host (Vercel).',
    )
    err.status = 503
    throw err
  }

  const fromAddress = String(process.env.SMTP_FROM || user).trim() || user
  const name =
    String(fromName || process.env.SMTP_FROM_NAME || 'Bladefin Technologies').trim()
  const host = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim()
  const port = Number(process.env.SMTP_PORT || 465)
  const secure =
    process.env.SMTP_SECURE != null
      ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
      : port === 465

  const started = Date.now()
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

  try {
    const info = await transporter.sendMail({
      from: `"${name}" <${fromAddress}>`,
      to,
      cc: cc || undefined,
      subject,
      text: text || undefined,
      html: html || undefined,
      replyTo: replyTo || fromAddress,
    })
    return {
      messageId: info.messageId || null,
      ms: Date.now() - started,
    }
  } finally {
    try {
      transporter.close()
    } catch {
      // ignore
    }
  }
}
