'use client'

import AppIcon from '../../../components/AppIcon'
import { resolveMediaUrl } from '../../utils/mediaUrl'

function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n <= 0) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function fileKind(file = {}) {
  const type = String(file.contentType || '').toLowerCase()
  const name = String(file.filename || '').toLowerCase()
  if (type.includes('pdf') || name.endsWith('.pdf')) return 'pdf'
  if (
    type.includes('word') ||
    type.includes('officedocument.wordprocessingml') ||
    name.endsWith('.doc') ||
    name.endsWith('.docx')
  ) {
    return 'word'
  }
  if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(name)) {
    return 'image'
  }
  if (type.includes('calendar') || name.endsWith('.ics')) return 'ics'
  return 'file'
}

function truncateName(name, max = 22) {
  const value = String(name || 'attachment')
  if (value.length <= max) return value
  const extMatch = value.match(/(\.[a-z0-9]{1,8})$/i)
  const ext = extMatch ? extMatch[1] : ''
  const base = value.slice(0, Math.max(8, max - ext.length - 1))
  return `${base}…${ext}`
}

/**
 * Gmail-style attachment cards for mailbox message detail.
 */
export default function MailboxAttachmentCards({ attachments = [] }) {
  if (!Array.isArray(attachments) || !attachments.length) return null

  const cards = []
  const links = []

  attachments.forEach((file, index) => {
    const kind = fileKind(file)
    const item = { ...file, index, kind }
    if (kind === 'ics') links.push(item)
    else cards.push(item)
  })

  return (
    <div className="cms-mailbox__attachments">
      {cards.length ? (
        <div className="cms-mailbox__attach-cards">
          {cards.map((file) => {
            const href = file.url ? resolveMediaUrl(file.url) : ''
            const sizeLabel = formatBytes(file.size)
            const label = truncateName(file.filename)

            if (file.kind === 'pdf' && href) {
              return (
                <article
                  key={`${file.filename}-${file.index}`}
                  className="cms-mailbox__attach-card is-pdf"
                >
                  <div className="cms-mailbox__attach-preview">
                    <iframe
                      className="cms-mailbox__attach-pdf"
                      title={file.filename}
                      src={`${href}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                    />
                  </div>
                  <div className="cms-mailbox__attach-footer">
                    <span className="cms-mailbox__attach-badge is-pdf" aria-hidden="true">
                      PDF
                    </span>
                    <span className="cms-mailbox__attach-filename" title={file.filename}>
                      {label}
                    </span>
                    <div className="cms-mailbox__attach-actions">
                      <a
                        className="cms-mailbox__attach-action"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        download={file.filename}
                        aria-label={`Download ${file.filename}`}
                        title="Download"
                      >
                        <AppIcon icon="lucide:download" size={15} />
                      </a>
                      <a
                        className="cms-mailbox__attach-action"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${file.filename}`}
                        title="Open"
                      >
                        <AppIcon icon="lucide:external-link" size={15} />
                      </a>
                    </div>
                  </div>
                </article>
              )
            }

            if (file.kind === 'image' && href) {
              return (
                <article
                  key={`${file.filename}-${file.index}`}
                  className="cms-mailbox__attach-card is-image"
                >
                  <div className="cms-mailbox__attach-preview">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={href} alt={file.filename || 'Attachment'} />
                  </div>
                  <div className="cms-mailbox__attach-footer">
                    <span className="cms-mailbox__attach-badge is-image" aria-hidden="true">
                      IMG
                    </span>
                    <span className="cms-mailbox__attach-filename" title={file.filename}>
                      {label}
                    </span>
                    <div className="cms-mailbox__attach-actions">
                      <a
                        className="cms-mailbox__attach-action"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        download={file.filename}
                        aria-label={`Download ${file.filename}`}
                        title="Download"
                      >
                        <AppIcon icon="lucide:download" size={15} />
                      </a>
                    </div>
                  </div>
                </article>
              )
            }

            const isWord = file.kind === 'word'
            return (
              <article
                key={`${file.filename}-${file.index}`}
                className={`cms-mailbox__attach-card is-doc${
                  isWord ? ' is-word' : ''
                }`}
              >
                <div className="cms-mailbox__attach-doc">
                  <div
                    className={`cms-mailbox__attach-doc-icon${
                      isWord ? ' is-word' : ''
                    }`}
                    aria-hidden="true"
                  >
                    <AppIcon
                      icon={isWord ? 'lucide:file-type' : 'lucide:file'}
                      size={28}
                    />
                  </div>
                  <div className="cms-mailbox__attach-doc-meta">
                    <p className="cms-mailbox__attach-doc-name" title={file.filename}>
                      {file.filename || 'Attachment'}
                    </p>
                    {sizeLabel ? (
                      <p className="cms-mailbox__attach-doc-size">{sizeLabel}</p>
                    ) : null}
                  </div>
                </div>
                <div className="cms-mailbox__attach-doc-actions">
                  {href ? (
                    <>
                      <a
                        className="cms-mailbox__attach-action"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${file.filename}`}
                        title="Open"
                      >
                        <AppIcon icon="lucide:external-link" size={15} />
                      </a>
                      <a
                        className="cms-mailbox__attach-action"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        download={file.filename}
                        aria-label={`Download ${file.filename}`}
                        title="Download"
                      >
                        <AppIcon icon="lucide:download" size={15} />
                      </a>
                    </>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      ) : null}

      {links.length ? (
        <ul className="cms-mailbox__attach-links">
          {links.map((file) => {
            const href = file.url ? resolveMediaUrl(file.url) : ''
            return (
              <li key={`${file.filename}-${file.index}`}>
                <AppIcon icon="lucide:calendar" size={15} />
                <span>{file.filename || 'invite.ics'}</span>
                {href ? (
                  <a href={href} download={file.filename} target="_blank" rel="noreferrer">
                    Download
                  </a>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
