'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import AppIcon from '../../../components/AppIcon'
import DialogCloseButton from '../../../components/DialogCloseButton'
import cmsAxios from '../../../store/api/cmsAxios'
import { resolveMediaUrl } from '../../utils/mediaUrl'

function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n <= 0) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

const CP1252_BYTES = {
  0x20ac: 0x80,
  0x201a: 0x82,
  0x0192: 0x83,
  0x201e: 0x84,
  0x2026: 0x85,
  0x2020: 0x86,
  0x2021: 0x87,
  0x02c6: 0x88,
  0x2030: 0x89,
  0x0160: 0x8a,
  0x2039: 0x8b,
  0x0152: 0x8c,
  0x017d: 0x8e,
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95,
  0x2013: 0x96,
  0x2014: 0x97,
  0x02dc: 0x98,
  0x2122: 0x99,
  0x0161: 0x9a,
  0x203a: 0x9b,
  0x0153: 0x9c,
  0x017e: 0x9e,
  0x0178: 0x9f,
}

function displayFilename(name) {
  const raw = String(name || 'attachment')
  if (!/[ÃÂâ]/.test(raw)) return raw
  try {
    const bytes = Uint8Array.from([...raw], (ch) => {
      const code = ch.charCodeAt(0)
      if (code <= 0xff) return code
      return CP1252_BYTES[code] ?? 0x3f
    })
    const decoded = new TextDecoder('utf-8').decode(bytes)
    if (decoded && !decoded.includes('\uFFFD') && decoded !== raw) return decoded
  } catch {
    // Keep the stored name if it is not recoverable UTF-8 mojibake.
  }
  return raw
    .replace(/â€“/g, '–')
    .replace(/â€”/g, '—')
    .replace(/â€™/g, '’')
    .replace(/â€œ/g, '“')
    .replace(/â€/g, '”')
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

function kindLabel(kind) {
  if (kind === 'pdf') return 'PDF'
  if (kind === 'word') return 'Word'
  if (kind === 'image') return 'Image'
  return 'File'
}

function AttachmentViewer({ file, onClose }) {
  const href = file?.url ? resolveMediaUrl(file.url) : ''
  const kind = fileKind(file)
  const filename = displayFilename(file?.filename)
  const [html, setHtml] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(kind === 'word')

  useEffect(() => {
    if (!file || kind !== 'word' || !file.url) return undefined
    let cancelled = false
    setLoading(true)
    setError('')
    setHtml('')
    cmsAxios
      .get('/mailbox/preview-file', {
        params: { url: file.url, filename: file.filename },
      })
      .then(({ data }) => {
        if (cancelled) return
        if (data?.data?.html) {
          setHtml(data.data.html)
          return
        }
        setError(data?.message || 'This document could not be previewed.')
      })
      .catch((err) => {
        if (cancelled) return
        setError(
          err.response?.data?.message ||
            'This document could not be previewed.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [file, kind])

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!file || typeof document === 'undefined') return null

  return createPortal(
    <div className="cms-mailbox__viewer" role="dialog" aria-modal="true" aria-label={filename || 'Attachment preview'}>
      <button
        type="button"
        className="cms-mailbox__viewer-backdrop"
        aria-label="Close preview"
        onClick={onClose}
      />
      <div className="cms-mailbox__viewer-panel">
        <header className="cms-mailbox__viewer-head">
          <div>
            <p className="cms-mailbox__viewer-kicker">Attachment</p>
            <h2>{filename || 'Attachment'}</h2>
          </div>
          <div className="cms-mailbox__viewer-actions">
            {href ? (
              <a href={href} target="_blank" rel="noreferrer" download={file.filename}>
                Download
              </a>
            ) : null}
            <DialogCloseButton onClick={onClose} />
          </div>
        </header>
        <div className="cms-mailbox__viewer-body">
          {kind === 'pdf' && href ? (
            <iframe title={filename} src={href} />
          ) : null}
          {kind === 'image' && href ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={href} alt={filename || 'Attachment'} />
          ) : null}
          {kind === 'word' ? (
            loading ? (
              <p className="cms-mailbox__viewer-status">Preparing document preview…</p>
            ) : error ? (
              <p className="cms-mailbox__viewer-status">{error}</p>
            ) : (
              <iframe title={filename} srcDoc={html} />
            )
          ) : null}
          {kind === 'file' ? (
            <p className="cms-mailbox__viewer-status">
              This file type cannot be previewed in the browser. Use Download to open it.
            </p>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/**
 * Compact attachment rows for mailbox message detail.
 */
export default function MailboxAttachmentCards({ attachments = [] }) {
  const [viewer, setViewer] = useState(null)

  if (!Array.isArray(attachments) || !attachments.length) return null

  const cards = []
  const links = []

  attachments.forEach((file, index) => {
    const kind = fileKind(file)
    const item = { ...file, index, kind, displayName: displayFilename(file.filename) }
    if (kind === 'ics') links.push(item)
    else cards.push(item)
  })

  function openViewer(file, event) {
    event?.preventDefault?.()
    event?.stopPropagation?.()
    if (!file?.url) return
    setViewer(file)
  }

  const total = cards.length + links.length

  return (
    <div className="cms-mailbox__attachments">
      <p className="cms-mailbox__attach-count">
        {total} {total === 1 ? 'Attachment' : 'Attachments'}
      </p>
      {cards.length ? (
        <div className="cms-mailbox__attach-cards">
          {cards.map((file) => {
            const href = file.url ? resolveMediaUrl(file.url) : ''
            const sizeLabel = formatBytes(file.size)
            const canPreview = Boolean(href) && ['pdf', 'image', 'word'].includes(file.kind)
            const meta = [kindLabel(file.kind), sizeLabel].filter(Boolean).join(' · ')

            return (
              <article
                key={`${file.filename}-${file.index}`}
                className={`cms-mailbox__attach-card is-${file.kind}`}
              >
                <button
                  type="button"
                  className="cms-mailbox__attach-main"
                  onClick={(event) => canPreview && openViewer(file, event)}
                  disabled={!canPreview}
                  aria-label={
                    canPreview
                      ? `View ${file.displayName}`
                      : file.displayName
                  }
                >
                  <span
                    className={`cms-mailbox__attach-thumb is-${file.kind}`}
                    aria-hidden="true"
                  >
                    {file.kind === 'image' && href ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={href} alt="" />
                    ) : (
                      <>
                        <AppIcon
                          icon={
                            file.kind === 'pdf'
                              ? 'lucide:file-text'
                              : file.kind === 'word'
                                ? 'lucide:file-type'
                                : file.kind === 'image'
                                  ? 'lucide:image'
                                  : 'lucide:file'
                          }
                          size={18}
                        />
                        <span>{kindLabel(file.kind)}</span>
                      </>
                    )}
                  </span>
                  <span className="cms-mailbox__attach-copy">
                    <span className="cms-mailbox__attach-name" title={file.displayName}>
                      {file.displayName}
                    </span>
                    {meta ? (
                      <span className="cms-mailbox__attach-meta">{meta}</span>
                    ) : null}
                  </span>
                </button>
                <div className="cms-mailbox__attach-actions">
                  {canPreview ? (
                    <button
                      type="button"
                      className="cms-mailbox__attach-btn"
                      onClick={(event) => openViewer(file, event)}
                    >
                      <AppIcon icon="lucide:eye" size={14} />
                      View
                    </button>
                  ) : null}
                  {href ? (
                    <a
                      className="cms-mailbox__attach-btn"
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      download={file.filename}
                    >
                      <AppIcon icon="lucide:download" size={14} />
                      Download
                    </a>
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
                <span>{file.displayName || 'invite.ics'}</span>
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

      {viewer ? (
        <AttachmentViewer file={viewer} onClose={() => setViewer(null)} />
      ) : null}
    </div>
  )
}
