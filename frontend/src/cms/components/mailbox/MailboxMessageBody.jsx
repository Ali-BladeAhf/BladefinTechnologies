'use client'

function parseFieldLines(text = '') {
  const fields = []
  for (const line of String(text).split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z][A-Za-z0-9 /_-]{0,40}):\s*(.+)$/)
    if (!match) continue
    const label = match[1].trim()
    const value = match[2].trim()
    if (!label || !value) continue
    if (/^bladefin/i.test(label)) continue
    if (/^(open mailbox|view leads)$/i.test(label)) continue
    if (/\/cms\/(inbox|leads)\/?$/i.test(value)) continue
    fields.push([label, value])
  }
  return fields
}

function isNotificationEmail(message = {}) {
  const blob = `${message.html || ''}\n${message.text || ''}\n${message.subject || ''}`
  if (/bf-notify-v\d/i.test(blob)) return true
  const lower = blob.toLowerCase()
  return (
    lower.includes('new contact enquiry') ||
    lower.includes('new job application') ||
    lower.includes('website contact enquiry') ||
    lower.includes('careers application')
  )
}

function notificationKind(message = {}) {
  const blob = `${message.subject || ''}\n${message.text || ''}`.toLowerCase()
  if (
    blob.includes('career') ||
    blob.includes('job application') ||
    blob.includes('applied for')
  ) {
    return 'careers'
  }
  return 'contact'
}

/**
 * Gmail-style left-aligned message body (especially for Contact / Apply notifications).
 */
export default function MailboxMessageBody({ message, loading }) {
  if (loading) {
    return (
      <div
        className="cms-mailbox__gmail-body is-loading"
        aria-busy="true"
        aria-label="Loading message"
      >
        <div className="cms-mailbox__body-skeleton" aria-hidden="true">
          <span className="cms-mailbox__skel cms-mailbox__skel--line cms-mailbox__skel--lg" />
          <span className="cms-mailbox__skel cms-mailbox__skel--line cms-mailbox__skel--md" />
          <span className="cms-mailbox__skel cms-mailbox__skel--line cms-mailbox__skel--full" />
          <span className="cms-mailbox__skel cms-mailbox__skel--line cms-mailbox__skel--full" />
          <span className="cms-mailbox__skel cms-mailbox__skel--line cms-mailbox__skel--sm" />
          <span className="cms-mailbox__skel cms-mailbox__skel--block" />
          <span className="cms-mailbox__skel cms-mailbox__skel--line cms-mailbox__skel--md" />
        </div>
      </div>
    )
  }

  if (!message) {
    return (
      <div className="cms-mailbox__gmail-body">No message body.</div>
    )
  }

  if (isNotificationEmail(message)) {
    const kind = notificationKind(message)
    const fields = parseFieldLines(message.text || '')
    const name =
      fields.find(([label]) => /^(full name|name)$/i.test(label))?.[1] ||
      'Someone'
    const role =
      fields.find(([label]) => /desired role/i.test(label))?.[1] || ''
    const service =
      fields.find(([label]) => /service/i.test(label))?.[1] || ''

    const intro =
      kind === 'careers'
        ? `${name} applied${role ? ` for ${role}` : ''} through the Careers page.`
        : `${name} sent a message through the website${
            service ? ` about ${service}` : ''
          }.`

    const title =
      kind === 'careers' ? 'New job application' : 'New contact enquiry'

    return (
      <div className="cms-mailbox__gmail-body">
        <p className="cms-mailbox__gmail-greeting">Hi team,</p>
        <p className="cms-mailbox__gmail-copy">
          <strong>{title}.</strong> {intro}
        </p>

        {fields.length ? (
          <div className="cms-mailbox__gmail-fields">
            {fields.map(([label, value]) => (
              <div key={`${label}-${value}`} className="cms-mailbox__gmail-field">
                <div className="cms-mailbox__gmail-field-label">{label}</div>
                <div className="cms-mailbox__gmail-field-value">{value}</div>
              </div>
            ))}
          </div>
        ) : (
          <pre className="cms-mailbox__gmail-pre">
            {message.text || message.snippet || ''}
          </pre>
        )}

        <p className="cms-mailbox__gmail-signoff">
          Thanks,
          <br />
          Bladefin Technologies
        </p>
      </div>
    )
  }

  if (message.html) {
    const srcDoc = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <base target="_blank" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      background: #fff !important;
      color: #202124;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 14px;
      line-height: 1.55;
    }
    body { padding: 4px 2px 12px; }
    table { max-width: 100% !important; width: 100% !important; border: none !important; border-radius: 0 !important; }
    td, th { text-align: left !important; }
    img { max-width: 100%; height: auto; }
    a { color: #1a73e8; }
  </style>
</head>
<body>${message.html}</body>
</html>`

    return (
      <iframe
        className="cms-mailbox__gmail-frame"
        title="Email body"
        sandbox=""
        srcDoc={srcDoc}
      />
    )
  }

  return (
    <div className="cms-mailbox__gmail-body">
      <pre className="cms-mailbox__gmail-pre">
        {message.text || message.snippet || 'No message body.'}
      </pre>
    </div>
  )
}
