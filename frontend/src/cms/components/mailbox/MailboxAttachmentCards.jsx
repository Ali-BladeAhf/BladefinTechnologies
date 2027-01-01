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

function AttachmentViewer({ file, onClose }) {
  const href = file?.url ? resolveMediaUrl(file.url) : ''
  const kind = fileKind(file)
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
    <div className="cms-mailbox__viewer" role="dialog" aria-modal="true" aria-label={file.filename || 'Attachment preview'}>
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
            <h2>{file.filename || 'Attachment'}</h2>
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
            <iframe title={file.filename} src={href} />
          ) : null}
          {kind === 'image' && href ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={href} alt={file.filename || 'Attachment'} />
          ) : null}
          {kind === 'word' ? (
            loading ? (
              <p className="cms-mailbox__viewer-status">Preparing document preview…</p>
            ) : error ? (
              <p className="cms-mailbox__viewer-status">{error}</p>
            ) : (
              <iframe title={file.filename} srcDoc={html} />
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
 * Gmail-style attachment cards for mailbox message detail.
 */
export default function MailboxAttachmentCards({ attachments = [] }) {
  const [viewer, setViewer] = useState(null)

  if (!Array.isArray(attachments) || !attachments.length) return null

  const cards = []
  const links = []

  attachments.forEach((file, index) => {
    const kind = fileKind(file)
    const item = { ...file, index, kind }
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
            const label = truncateName(file.filename)
            const canPreview = Boolean(href) && ['pdf', 'image', 'word'].includes(file.kind)

            if ((file.kind === 'pdf' || file.kind === 'image') && href) {
              return (
                <article
                  key={`${file.filename}-${file.index}`}
                  className={`cms-mailbox__attach-card ${
                    file.kind === 'pdf' ? 'is-pdf' : 'is-image'
                  }`}
                >
                  <button
                    type="button"
                    className="cms-mailbox__attach-preview"
                    onClick={(event) => openViewer(file, event)}
                    aria-label={`View ${file.filename}`}
                  >
                    {file.kind === 'pdf' ? (
                      <iframe
                        className="cms-mailbox__attach-pdf"
                        title={file.filename}
                        src={`${href}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={href} alt={file.filename || 'Attachment'} />
                    )}
                  </button>
                  <div className="cms-mailbox__attach-footer">
                    <span
                      className={`cms-mailbox__attach-badge ${
                        file.kind === 'pdf' ? 'is-pdf' : 'is-image'
                      }`}
                      aria-hidden="true"
                    >
                      {file.kind === 'pdf' ? 'PDF' : 'IMG'}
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
                      <button
                        type="button"
                        className="cms-mailbox__attach-action"
                        onClick={(event) => openViewer(file, event)}
                        aria-label={`View ${file.filename}`}
                        title="View"
                      >
                        <AppIcon icon="lucide:external-link" size={15} />
                      </button>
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
                <button
                  type="button"
                  className="cms-mailbox__attach-doc"
                  onClick={(event) => canPreview && openViewer(file, event)}
                  disabled={!canPreview}
                >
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
                </button>
                <div className="cms-mailbox__attach-doc-actions">
                  {href ? (
                    <>
                      {canPreview ? (
                        <button
                          type="button"
                          className="cms-mailbox__attach-action"
                          onClick={(event) => openViewer(file, event)}
                          aria-label={`View ${file.filename}`}
                          title="View"
                        >
                          <AppIcon icon="lucide:eye" size={15} />
                        </button>
                      ) : null}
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

      {viewer ? (
        <AttachmentViewer file={viewer} onClose={() => setViewer(null)} />
      ) : null}
    </div>
  )
}
