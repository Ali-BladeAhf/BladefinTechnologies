import nodemailer from 'nodemailer'
import env from '../config/env.js'

let transporter = null

function isMailConfigured() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass)
}

function getTransporter() {
  if (!isMailConfigured()) {
    throw new Error(
      'SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in the server environment.',
    )
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure, // true for 465, false for 587 + STARTTLS
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    })
  }

  return transporter
}

/**
 * Verify SMTP credentials (useful for health/diagnostics).
 */
export async function verifyMailer() {
  if (!isMailConfigured()) {
    return { ok: false, message: 'SMTP env vars missing' }
  }
  await getTransporter().verify()
  return { ok: true, message: 'SMTP connection verified' }
}

/**
 * Send an email via the configured SMTP account.
 * @param {{
 *   to?: string|string[],
 *   subject: string,
 *   text: string,
 *   html?: string,
 *   replyTo?: string,
 *   attachments?: import('nodemailer').SendMailOptions['attachments'],
 * }} options
 */
export async function sendMail({
  to = env.smtp.to,
  subject,
  text,
  html,
  replyTo,
  attachments,
}) {
  const fromAddress = env.smtp.from || env.smtp.user
  const fromName = env.smtp.fromName || 'Bladefin Technologies'
  const info = await getTransporter().sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to,
    subject,
    text,
    html: html || undefined,
    replyTo: replyTo || undefined,
    attachments: attachments || undefined,
  })
  return info
}

export { isMailConfigured }

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function rowsToHtml(rows) {
  const body = rows
    .filter(([, value]) => value != null && String(value).trim() !== '')
    .map(
      ([label, value]) =>
        `<tr>
          <td style="padding:8px 12px;border:1px solid #d7e2e3;font-weight:600;color:#003a3e;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border:1px solid #d7e2e3;color:#1a1f20;white-space:pre-wrap;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join('')

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f7f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #d7e2e3;">
      <tr>
        <td style="padding:18px 20px;background:linear-gradient(135deg,#0a8a8f,#003a3e);color:#fff;font-size:18px;font-weight:700;">
          Bladefin Technologies
        </td>
      </tr>
      <tr>
        <td style="padding:20px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
            ${body}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function rowsToText(rows) {
  return rows
    .filter(([, value]) => value != null && String(value).trim() !== '')
    .map(([label, value]) => `${label}: ${String(value).trim()}`)
    .join('\n')
}

/**
 * Notify HR of a contact-form enquiry.
 */
export async function sendContactEnquiryEmail(payload) {
  const rows = [
    ['Type', 'Website contact enquiry'],
    ['Name', payload.name],
    ['Email', payload.email],
    ['Phone', payload.phone],
    ['Service', payload.service],
    ['Message', payload.message],
    ['Page', payload.page || '/contact'],
    ['Submitted', new Date().toISOString()],
  ]

  return sendMail({
    subject: `New contact enquiry from ${payload.name || payload.email}`,
    text: rowsToText(rows),
    html: rowsToHtml(rows),
    replyTo: payload.email,
  })
}

/**
 * Notify HR of a careers application (optional CV attachment).
 */
export async function sendCareersApplicationEmail(payload, attachment) {
  const rows = [
    ['Type', 'Careers application'],
    ['Full name', payload.fullName],
    ['Email', payload.email],
    ['Phone', payload.phone],
    ['Gender', payload.gender],
    ['Current title', payload.currentTitle],
    ['Desired role', payload.desiredRole],
    ['Role type', payload.roleType],
    ['Notes', payload.notes],
    ['CV file', attachment?.filename || 'Not attached'],
    ['Submitted', new Date().toISOString()],
  ]

  const attachments = attachment?.content
    ? [
        {
          filename: attachment.filename,
          content: attachment.content,
          contentType: attachment.contentType,
        },
      ]
    : undefined

  return sendMail({
    subject: `New career application: ${payload.desiredRole || 'General'} — ${payload.fullName || payload.email}`,
    text: rowsToText(rows),
    html: rowsToHtml(rows),
    replyTo: payload.email,
    attachments,
  })
}
