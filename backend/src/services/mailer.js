import dns from 'dns'
import nodemailer from 'nodemailer'
import env from '../config/env.js'

let transporter = null
let warming = null
/** After SMTP timeouts, skip further SMTP attempts (use HTTPS only). */
let smtpUnavailable = false
let smtpUnavailableReason = ''

function hasSmtpConfig() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass)
}

function hasHttpsMailConfig() {
  return Boolean(
    String(process.env.RESEND_API_KEY || '').trim() ||
      String(process.env.EMAIL_WEBHOOK_URL || '').trim(),
  )
}

function isMailConfigured() {
  return hasSmtpConfig() || hasHttpsMailConfig()
}

/** Prefer IPv4 — some hosts stall on IPv6 DNS to Gmail. */
function lookupIpv4(hostname, _options, callback) {
  dns.lookup(hostname, { family: 4 }, callback)
}

/**
 * Prefer implicit TLS on 465 for Gmail when STARTTLS on 587 is flaky.
 * Allow env override; also try Gmail service preset.
 */
function resolveSmtpEndpoint() {
  const host = String(env.smtp.host || '').trim() || 'smtp.gmail.com'
  const configuredPort = Number(env.smtp.port) || 587
  const force465 =
    String(process.env.SMTP_FORCE_465 || '').toLowerCase() === 'true' ||
    (host.includes('gmail.com') && configuredPort === 587)
  const port = force465 ? 465 : configuredPort
  const secure =
    force465 ||
    env.smtp.secure ||
    port === 465
  return { host, port, secure }
}

function buildTransportOptions() {
  const { host, port, secure } = resolveSmtpEndpoint()
  const isGmail = /gmail\.com$/i.test(host)
  const base = {
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
    // Keep one hot connection so invites don't wait on a cold TLS handshake.
    pool: true,
    maxConnections: 1,
    maxMessages: 100,
    rateDelta: 1000,
    rateLimit: 8,
    // Fail fast — dead sockets should not burn tens of seconds per invite.
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 15_000,
    tls: { minVersion: 'TLSv1.2', servername: host },
    lookup: lookupIpv4,
  }

  if (isGmail) {
    // Nodemailer's Gmail preset uses the correct host/ports and avoids STARTTLS quirks.
    return {
      ...base,
      service: 'gmail',
      host,
      port,
      secure,
    }
  }

  return {
    ...base,
    host,
    port,
    secure,
    requireTLS: !secure && port === 587,
  }
}

function attachTransportGuards(next) {
  next.on('error', (err) => {
    console.error('[mailer] transport error:', err.message || err)
    resetMailerTransport()
  })
  return next
}

function getTransporter() {
  if (!isMailConfigured()) {
    throw new Error(
      'SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in the server environment.',
    )
  }

  if (!transporter) {
    const opts = buildTransportOptions()
    console.log(
      `[mailer] creating transport host=${opts.host || 'service'} port=${opts.port} secure=${opts.secure}`,
    )
    transporter = attachTransportGuards(nodemailer.createTransport(opts))
  }

  return transporter
}

/** Alternate endpoint when the primary socket times out (587 ↔ 465). */
function buildFallbackTransportOptions() {
  const primary = resolveSmtpEndpoint()
  const use465 = primary.port !== 465
  return {
    host: primary.host,
    port: use465 ? 465 : 587,
    secure: use465,
    requireTLS: !use465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
    pool: true,
    maxConnections: 1,
    maxMessages: 50,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 15_000,
    tls: { minVersion: 'TLSv1.2', servername: primary.host },
    lookup: lookupIpv4,
  }
}

/** Drop cached transporter after hard SMTP failures so the next send reconnects. */
export function resetMailerTransport() {
  if (transporter) {
    try {
      transporter.close()
    } catch {
      // ignore close errors
    }
  }
  transporter = null
  warming = null
}

/**
 * Open + authenticate the pooled SMTP socket at boot so the first staff invite
 * does not pay a cold-start TLS handshake penalty.
 */
function markSmtpUnavailable(reason) {
  smtpUnavailable = true
  smtpUnavailableReason = String(reason || 'SMTP unavailable')
  resetMailerTransport()
}

export async function warmMailer() {
  if (!isMailConfigured()) {
    return { ok: false, message: 'SMTP env vars missing' }
  }
  if (hasHttpsMailConfig()) {
    const via = process.env.RESEND_API_KEY
      ? 'resend'
      : 'email_webhook'
    console.log(`[mailer] HTTPS mail ready via=${via}`)
    return { ok: true, via }
  }
  if (warming) return warming
  warming = (async () => {
    const started = Date.now()
    try {
      await getTransporter().verify()
      const ms = Date.now() - started
      smtpUnavailable = false
      smtpUnavailableReason = ''
      console.log(`[mailer] SMTP pool ready (${ms}ms) host=${env.smtp.host}:${env.smtp.port}`)
      return { ok: true, ms }
    } catch (err) {
      markSmtpUnavailable(err.message || err)
      console.error(
        '[mailer] SMTP warmup failed. Staff OTPs will not send until RESEND_API_KEY, EMAIL_WEBHOOK_URL, or working SMTP_* is set:',
        err.message || err,
      )
      return { ok: false, message: err.message || String(err) }
    } finally {
      warming = null
    }
  })()
  return warming
}

export async function verifyMailer() {
  if (!isMailConfigured()) {
    return { ok: false, message: 'SMTP env vars missing' }
  }
  const started = Date.now()
  await getTransporter().verify()
  return { ok: true, message: 'SMTP connection verified', ms: Date.now() - started }
}

async function sendOnce(mail) {
  const fromAddress = env.smtp.from || env.smtp.user
  const fromName = env.smtp.fromName || 'Bladefin Technologies'
  return getTransporter().sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: mail.to,
    cc: mail.cc || undefined,
    subject: mail.subject,
    text: mail.text,
    html: mail.html || undefined,
    replyTo: mail.replyTo || undefined,
    attachments: mail.attachments || undefined,
    inReplyTo: mail.inReplyTo || undefined,
    references: mail.references || undefined,
    headers: mail.headers || undefined,
  })
}

async function sendViaResend(payload) {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim()
  if (!apiKey) throw new Error('RESEND_API_KEY is not set')
  if (payload.attachments?.length) {
    throw new Error('Resend path does not support attachments yet; use SMTP/webhook')
  }
  const fromAddress =
    process.env.RESEND_FROM || env.smtp.from || env.smtp.user
  const fromName = env.smtp.fromName || 'Bladefin Technologies'
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${fromAddress}>`,
      to: [payload.to],
      cc: payload.cc || undefined,
      subject: payload.subject,
      html: payload.html || undefined,
      text: payload.text || undefined,
      reply_to: payload.replyTo || env.smtp.from || env.smtp.user || undefined,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.message || `Resend HTTP ${res.status}`)
  }
  return { messageId: data?.id || `resend-${Date.now()}`, provider: 'resend' }
}

async function sendViaEmailWebhook(payload) {
  const url = String(process.env.EMAIL_WEBHOOK_URL || '').trim()
  if (!url) throw new Error('EMAIL_WEBHOOK_URL is not set')
  const secret = String(process.env.EMAIL_WEBHOOK_SECRET || '').trim()
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(secret ? { 'x-email-secret': secret } : {}),
    },
    body: JSON.stringify({
      secret: secret || undefined,
      to: payload.to,
      cc: payload.cc || undefined,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
      replyTo: payload.replyTo || env.smtp.from || env.smtp.user,
      fromName: env.smtp.fromName || 'Bladefin Technologies',
      from: env.smtp.from || env.smtp.user,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(
      data?.message ||
        `Email webhook HTTP ${res.status}: ${JSON.stringify(data).slice(0, 180)}`,
    )
  }
  return {
    messageId: data?.messageId || `webhook-${Date.now()}`,
    provider: 'webhook',
  }
}

async function sendViaSmtpWithFallback(payload) {
  try {
    return await sendOnce(payload)
  } catch (err) {
    console.error('[mailer] primary SMTP failed:', err.message || err)
    resetMailerTransport()
    const fallback = attachTransportGuards(
      nodemailer.createTransport(buildFallbackTransportOptions()),
    )
    transporter = fallback
    return fallback.sendMail({
      from: `"${env.smtp.fromName || 'Bladefin Technologies'}" <${
        env.smtp.from || env.smtp.user
      }>`,
      to: payload.to,
      cc: payload.cc || undefined,
      subject: payload.subject,
      text: payload.text,
      html: payload.html || undefined,
      replyTo: payload.replyTo || undefined,
      attachments: payload.attachments || undefined,
      inReplyTo: payload.inReplyTo || undefined,
      references: payload.references || undefined,
      headers: payload.headers || undefined,
    })
  }
}

export async function sendMail({
  to = env.smtp.to,
  cc,
  subject,
  text,
  html,
  replyTo,
  attachments,
  inReplyTo,
  references,
  headers,
}) {
  const payload = {
    to,
    cc,
    subject,
    text,
    html,
    replyTo,
    attachments,
    inReplyTo,
    references,
    headers,
  }
  const started = Date.now()
  const preferHttps =
    String(process.env.EMAIL_PREFER_HTTPS || 'true').toLowerCase() !== 'false'

  try {
    // Prefer HTTPS providers when configured.
    if (preferHttps && String(process.env.RESEND_API_KEY || '').trim()) {
      const info = await sendViaResend(payload)
      console.log(
        `[mailer] sent via=resend to=${to} subject="${subject}" ms=${Date.now() - started} id=${info.messageId}`,
      )
      return info
    }
    if (preferHttps && String(process.env.EMAIL_WEBHOOK_URL || '').trim()) {
      const info = await sendViaEmailWebhook(payload)
      console.log(
        `[mailer] sent via=webhook to=${to} subject="${subject}" ms=${Date.now() - started} id=${info.messageId}`,
      )
      return info
    }

    if (!hasSmtpConfig()) {
      throw new Error(
        'No mail provider configured. Set RESEND_API_KEY or SMTP_*.',
      )
    }

    // Do not burn tens of seconds per invite on a known-dead SMTP path.
    if (smtpUnavailable) {
      throw new Error(
        `SMTP unavailable on this host (${smtpUnavailableReason || 'connection timeout'}). Set RESEND_API_KEY or EMAIL_WEBHOOK_URL so staff OTPs can send over HTTPS.`,
      )
    }

    const info = await sendViaSmtpWithFallback(payload)
    console.log(
      `[mailer] sent via=smtp to=${to} subject="${subject}" ms=${Date.now() - started} id=${info.messageId || ''}`,
    )
    return info
  } catch (err) {
    const msg = String(err.message || err)
    if (/timeout|ETIMEDOUT|ECONNREFUSED|ENOTFOUND/i.test(msg)) {
      markSmtpUnavailable(msg)
    }
    console.error(
      `[mailer] send failed to=${to} ms=${Date.now() - started}:`,
      msg,
    )
    // Last resort: if SMTP was preferred/failed, try HTTPS providers.
    if (String(process.env.RESEND_API_KEY || '').trim()) {
      try {
        const info = await sendViaResend(payload)
        console.log(`[mailer] recovered via=resend to=${to} id=${info.messageId}`)
        return info
      } catch (resendErr) {
        console.error('[mailer] resend recovery failed:', resendErr.message || resendErr)
      }
    }
    if (String(process.env.EMAIL_WEBHOOK_URL || '').trim()) {
      try {
        const info = await sendViaEmailWebhook(payload)
        console.log(`[mailer] recovered via=webhook to=${to} id=${info.messageId}`)
        return info
      } catch (hookErr) {
        console.error('[mailer] webhook recovery failed:', hookErr.message || hookErr)
      }
    }
    throw err
  }
}

/**
 * Queue outbound mail without blocking the HTTP response.
 * Starts the send on the next tick so the response can flush first.
 */
export function queueSendMail(payload, label = 'mail') {
  setImmediate(() => {
    const started = Date.now()
    void sendMail(payload)
      .then((info) => {
        console.log(
          `[${label}] delivered to=${payload.to} ms=${Date.now() - started} id=${info?.messageId || ''}`,
        )
      })
      .catch((err) => {
        console.error(
          `[${label}] failed to=${payload.to} ms=${Date.now() - started}:`,
          err.message || err,
        )
      })
  })
}

export function getMailDeliveryMode() {
  if (hasHttpsMailConfig()) return 'https'
  if (hasSmtpConfig() && !smtpUnavailable) return 'smtp'
  if (hasSmtpConfig() && smtpUnavailable) return 'unavailable'
  return 'none'
}

export { isMailConfigured }

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatSubmittedAt(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return String(value || '')
  try {
    return (
      new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'UTC',
      }).format(date) + ' UTC'
    )
  } catch {
    return date.toISOString()
  }
}

/**
 * Simple notification email — Google-style centered card, light border, airy padding.
 */
function buildNotificationEmail({
  title,
  intro,
  fields,
  cvNote,
  links = [],
}) {
  const visible = fields.filter(
    ([, value]) => value != null && String(value).trim() !== '',
  )

  const detailBlocks = visible
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:0 0 14px;font-family:Arial,Helvetica,sans-serif;">
          <div style="font-size:12px;font-weight:700;color:#5f6368;margin:0 0 2px;">
            ${escapeHtml(label)}
          </div>
          <div style="font-size:14px;line-height:1.55;color:#202124;white-space:pre-wrap;word-break:break-word;">
            ${escapeHtml(value)}
          </div>
        </td>
      </tr>`,
    )
    .join('')

  const linkRow =
    Array.isArray(links) && links.length
      ? `<tr>
        <td style="padding:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.8;">
          ${links
            .map(
              (link, index) =>
                `${index > 0 ? '<span style="color:#dadce0;padding:0 8px;">·</span>' : ''}<a href="${escapeHtml(link.href)}" style="color:#1a73e8;text-decoration:underline;">${escapeHtml(link.label)}</a>`,
            )
            .join('')}
        </td>
      </tr>`
      : ''

  const text = [
    'Hi team,',
    '',
    `${title}.`,
    intro ? intro : '',
    '',
    ...visible.map(([label, value]) => `${label}: ${String(value).trim()}`),
    cvNote ? `\n${cvNote}` : '',
    links.length
      ? `\n${links.map((link) => `${link.label}: ${link.href}`).join('\n')}`
      : '',
    '',
    'Thanks,',
    'Bladefin Technologies',
  ]
    .filter((line) => line !== undefined)
    .join('\n')

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <!-- bf-notify-v5 -->
</head>
<body style="margin:0;padding:0;background:#ffffff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffffff;">
    <tr>
      <td style="padding:16px 8px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#202124;">
        <p style="margin:0 0 12px;">Hi team,</p>
        <p style="margin:0 0 12px;"><strong>${escapeHtml(title)}.</strong>${
          intro ? ` ${escapeHtml(intro)}` : ''
        }</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border-collapse:collapse;">
          ${detailBlocks}
        </table>
        ${
          cvNote
            ? `<p style="margin:8px 0 12px;color:#5f6368;">${escapeHtml(cvNote)}</p>`
            : ''
        }
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          ${linkRow}
        </table>
        <p style="margin:18px 0 0;color:#202124;">
          Thanks,<br />
          Bladefin Technologies
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { html, text }
}

function decodeHtmlEntities(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function stripTags(value) {
  return decodeHtmlEntities(String(value || '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function extractLegacyFields(html = '', text = '') {
  const fields = {}
  const htmlPairs = [
    ...String(html).matchAll(
      /<td[^>]*>\s*([^<]+?)\s*<\/td>\s*<td[^>]*>\s*([\s\S]*?)\s*<\/td>/gi,
    ),
  ]
  for (const match of htmlPairs) {
    const label = stripTags(match[1])
    const value = stripTags(match[2])
    if (label && value) fields[label.toLowerCase()] = value
  }
  for (const match of String(text).matchAll(/^([^:\n]+):\s*(.+)$/gm)) {
    const label = String(match[1] || '').trim()
    const value = String(match[2] || '').trim()
    if (label && value && !fields[label.toLowerCase()]) {
      fields[label.toLowerCase()] = value
    }
  }
  return fields
}

function isLegacyNotificationEmail({ html = '', text = '', subject = '' } = {}) {
  const blob = `${html}\n${text}\n${subject}`
  if (blob.includes('bf-notify-v5')) return false
  const lower = blob.toLowerCase()
  const isContact =
    lower.includes('website contact enquiry') ||
    lower.includes('new contact enquiry') ||
    lower.includes('website enquiry') ||
    /bf-notify-v[234]/i.test(blob)
  const isCareers =
    lower.includes('careers application') ||
    lower.includes('new career application') ||
    lower.includes('job application') ||
    lower.includes('new job application') ||
    /bf-notify-v[234]/i.test(blob)
  return isContact || isCareers
}

const CMS_LINK_LINE =
  /^(open mailbox|view leads)\s*:?\s*\S*$/i
const CMS_LINK_URL = /https?:\/\/[^\s"'<>]+\/cms\/(inbox|leads)\/?/i
const CMS_LINK_URL_G = /https?:\/\/[^\s"'<>]+\/cms\/(inbox|leads)\/?/gi

/**
 * Remove unused CMS shortcut links from stored notification emails.
 * Staff already work inside the CMS, and localhost URLs must not appear in mail.
 */
export function stripNotificationCmsLinks({ html = '', text = '' } = {}) {
  const originalHtml = String(html || '')
  const originalText = String(text || '')
  if (
    !CMS_LINK_URL.test(originalHtml) &&
    !CMS_LINK_URL.test(originalText) &&
    !/open mailbox|view leads/i.test(`${originalHtml}\n${originalText}`)
  ) {
    return null
  }

  const nextHtml = originalHtml
    .replace(
      /<a\b[^>]*href=["'][^"']*\/cms\/(?:inbox|leads)\/?["'][^>]*>[\s\S]*?<\/a>/gi,
      '',
    )
    .replace(/<span[^>]*>\s*·\s*<\/span>/gi, '')
    .replace(/Open mailbox|View leads/gi, '')
    .replace(CMS_LINK_URL_G, '')

  const nextText = originalText
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim()
      if (!trimmed) return true
      if (CMS_LINK_LINE.test(trimmed)) return false
      if (/^(open mailbox|view leads)$/i.test(trimmed)) return false
      if (CMS_LINK_URL.test(trimmed) && /\/cms\/(inbox|leads)/i.test(trimmed)) {
        return false
      }
      return true
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')

  if (nextHtml === originalHtml && nextText === originalText) return null
  return { html: nextHtml, text: nextText }
}

/**
 * Rewrite old contact/careers notification HTML into the simple template.
 */
export function upgradeLegacyNotificationEmail({
  html = '',
  text = '',
  subject = '',
} = {}) {
  if (!isLegacyNotificationEmail({ html, text, subject })) return null

  const fields = extractLegacyFields(html, text)
  const type = String(fields.type || '').toLowerCase()
  const isCareers =
    type.includes('career') ||
    String(subject).toLowerCase().includes('career') ||
    String(subject).toLowerCase().includes('application')

  const submittedRaw = fields.submitted || ''
  const submitted = submittedRaw
    ? formatSubmittedAt(submittedRaw)
    : formatSubmittedAt(new Date())

  if (isCareers) {
    const cvName = fields['cv file'] || fields.cv || ''
    const fullName = fields['full name'] || fields.name || 'Someone'
    const role = fields['desired role'] || 'a role'
    return buildNotificationEmail({
      title: 'New job application',
      intro: `${fullName} applied for ${role} through the Careers page.`,
      fields: [
        ['Full name', fields['full name'] || fields.name],
        ['Email', fields.email],
        ['Phone', fields.phone],
        ['Gender', fields.gender],
        ['Current title', fields['current title']],
        ['Desired role', fields['desired role']],
        ['Role type', fields['role type']],
        ['Notes', fields.notes],
        ['CV', cvName && cvName !== 'Not attached' ? cvName : ''],
        ['Submitted', submitted],
      ],
      cvNote:
        cvName && cvName !== 'Not attached'
          ? `The CV is attached to this email (${cvName}). You can also download it from Mailbox.`
          : 'No CV was attached with this application.',
    })
  }

  const name = fields.name || 'Someone'
  const service = fields.service ? ` about ${fields.service}` : ''
  return buildNotificationEmail({
    title: 'New contact enquiry',
    intro: `${name} sent a message through the website${service}.`,
    fields: [
      ['Name', fields.name],
      ['Email', fields.email],
      ['Phone', fields.phone],
      ['Service', fields.service],
      ['Message', fields.message],
      ['Submitted', submitted],
    ],
  })
}

export async function upgradeStoredNotificationEmails() {
  const MailboxMessage = (await import('../models/MailboxMessage.js')).default
  const candidates = await MailboxMessage.find({
    $or: [
      {
        html: {
          $regex:
            'Website contact enquiry|Careers application|New contact enquiry|New job application|#d7e2e3|bf-notify-v2|bf-notify-v3',
          $options: 'i',
        },
      },
      {
        text: {
          $regex:
            'Website contact enquiry|Careers application|New contact enquiry|New job application',
          $options: 'i',
        },
      },
      {
        subject: {
          $regex: 'contact enquiry|career application',
          $options: 'i',
        },
      },
    ],
  }).limit(400)

  let upgraded = 0
  for (const doc of candidates) {
    const stripped = stripNotificationCmsLinks({
      html: doc.html,
      text: doc.text,
    })
    if (stripped) {
      doc.html = stripped.html
      doc.text = stripped.text
    }
    if (String(doc.html || '').includes('bf-notify-v5')) {
      if (stripped) {
        doc.snippet = String(doc.text || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 180)
        // eslint-disable-next-line no-await-in-loop
        await doc.save()
        upgraded += 1
      }
      continue
    }
    const next = upgradeLegacyNotificationEmail({
      html: doc.html,
      text: doc.text,
      subject: doc.subject,
    })
    if (!next) continue
    doc.html = next.html
    doc.text = next.text
    doc.snippet = String(next.text || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180)
    // eslint-disable-next-line no-await-in-loop
    await doc.save()
    upgraded += 1
  }

  // Attach careers CVs from Application records where mailbox rows have none
  let linked = 0
  try {
    const { ensureMessageAttachments } = await import('./mailbox.js')
    const careerRows = await MailboxMessage.find({
      $and: [
        {
          $or: [
            {
              subject: {
                $regex: 'career application|job application',
                $options: 'i',
              },
            },
            {
              html: {
                $regex: 'job application|careers application',
                $options: 'i',
              },
            },
          ],
        },
        {
          $or: [
            { attachments: { $exists: false } },
            { attachments: { $size: 0 } },
          ],
        },
      ],
    }).limit(200)

    for (const row of careerRows) {
      // eslint-disable-next-line no-await-in-loop
      const attachments = await ensureMessageAttachments(row)
      if (attachments.length) linked += 1
    }
  } catch (err) {
    console.error('[mailer] CV link pass failed:', err.message)
  }

  return { scanned: candidates.length, upgraded, linked }
}

export async function sendContactEnquiryEmail(payload) {
  const submitted = formatSubmittedAt(payload.submittedAt || new Date())
  const name = payload.name || 'Someone'
  const service = payload.service ? ` about ${payload.service}` : ''
  const { html, text } = buildNotificationEmail({
    title: 'New contact enquiry',
    intro: `${name} sent a message through the website${service}.`,
    fields: [
      ['Name', payload.name],
      ['Email', payload.email],
      ['Phone', payload.phone],
      ['Service', payload.service],
      ['Message', payload.message],
      ['Submitted', submitted],
    ],
  })

  return sendMail({
    subject: `New contact enquiry from ${payload.name || payload.email}`,
    text,
    html,
    replyTo: payload.email,
  })
}

export async function sendCareersApplicationEmail(payload, attachment) {
  const submitted = formatSubmittedAt(payload.submittedAt || new Date())
  const hasCv = Boolean(attachment?.filename && attachment?.content)
  const fullName = payload.fullName || 'Someone'
  const role = payload.desiredRole || 'a role'
  const { html, text } = buildNotificationEmail({
    title: 'New job application',
    intro: `${fullName} applied for ${role} through the Careers page.`,
    fields: [
      ['Full name', payload.fullName],
      ['Email', payload.email],
      ['Phone', payload.phone],
      ['Gender', payload.gender],
      ['Current title', payload.currentTitle],
      ['Desired role', payload.desiredRole],
      ['Role type', payload.roleType],
      ['Notes', payload.notes],
      ['CV', hasCv ? attachment.filename : ''],
      ['Submitted', submitted],
    ],
    cvNote: hasCv
      ? `The CV is attached to this email (${attachment.filename}).`
      : 'No CV was attached with this application.',
  })

  const attachments = hasCv
    ? [
        {
          filename: attachment.filename,
          content: attachment.content,
          contentType: attachment.contentType || 'application/octet-stream',
        },
      ]
    : undefined

  return sendMail({
    subject: `New career application: ${payload.desiredRole || 'General'} — ${payload.fullName || payload.email}`,
    text,
    html,
    replyTo: payload.email,
    attachments,
  })
}
