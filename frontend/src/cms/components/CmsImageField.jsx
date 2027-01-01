'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import AppIcon from '../../components/AppIcon'
import DialogCloseButton from '../../components/DialogCloseButton'
import { resolveMediaUrl, uploadCmsMedia } from '../utils/mediaUrl'
import '../styles/CmsImageField.css'
import '../../styles/DialogCloseButton.css'

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']
const MAX_BYTES = 10 * 1024 * 1024

function detectMode(value) {
  if (!value) return 'url'
  if (
    String(value).startsWith('/uploads/') ||
    /res\.cloudinary\.com/i.test(String(value))
  ) {
    return 'upload'
  }
  return 'url'
}

function isAllowedImage(file) {
  if (!file) return false
  if (ALLOWED_TYPES.includes(file.type)) return true
  const lower = file.name.toLowerCase()
  return ALLOWED_EXT.some((ext) => lower.endsWith(ext))
}

function UploadFolderArt() {
  return (
    <svg
      className="cms-image-field__drop-art"
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M18 34c0-5.5 4.5-10 10-10h18.2l6.4 6.2H92c5.5 0 10 4.5 10 10v36c0 5.5-4.5 10-10 10H28c-5.5 0-10-4.5-10-10V34Z"
        fill="#0a5a5f"
      />
      <path
        d="M18 42h84v34c0 5.5-4.5 10-10 10H28c-5.5 0-10-4.5-10-10V42Z"
        fill="#003a3e"
      />
      <rect x="42" y="18" width="28" height="36" rx="3" fill="#ffffff" stroke="#d7e2e3" />
      <path d="M48 28h16M48 34h16M48 40h10" stroke="#9aabad" strokeWidth="2" strokeLinecap="round" />
      <rect x="58" y="28" width="26" height="34" rx="3" fill="#ffffff" stroke="#d7e2e3" />
      <rect x="63" y="34" width="10" height="8" rx="1.5" fill="#0a8a8f" opacity="0.85" />
      <rect x="75" y="34" width="5" height="8" rx="1" fill="#5ec4c8" />
      <path d="M63 48h16M63 54h12" stroke="#9aabad" strokeWidth="2" strokeLinecap="round" />
      <circle cx="28" cy="28" r="3.5" fill="#5ec4c8" opacity="0.7" />
      <circle cx="96" cy="30" r="2.5" fill="#0a8a8f" opacity="0.55" />
    </svg>
  )
}

function UploadProgressArt({ progress }) {
  const clamped = Math.max(0, Math.min(100, progress))
  const radius = 22
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped / 100)

  return (
    <div className="cms-image-field__upload-progress" aria-hidden="true">
      <svg className="cms-image-field__upload-ring" viewBox="0 0 56 56">
        <circle
          className="cms-image-field__upload-ring-track"
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          strokeWidth="4"
        />
        <circle
          className="cms-image-field__upload-ring-value"
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="cms-image-field__upload-pct">{Math.round(clamped)}%</span>
    </div>
  )
}

function FieldLike({ label, value, children }) {
  const filled = value != null && String(value).length > 0
  return (
    <label className={`cms-home__field cms-home__field--full${filled ? ' is-filled' : ''}`}>
      {children}
      <span className="cms-home__label">{label}</span>
    </label>
  )
}

/**
 * Compact image field: choose URL or Upload.
 * Upload opens a centered dialog (careers-style dropzone).
 */
export default function CmsImageField({
  label = 'Image',
  value = '',
  altValue = '',
  onChange,
  onAltChange,
  showAlt = true,
  folder = 'home',
}) {
  const id = useId()
  const fileInputRef = useRef(null)
  const [mode, setMode] = useState(() => detectMode(value))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [phase, setPhase] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setMode(detectMode(value))
  }, [value])

  useEffect(() => {
    if (!dialogOpen) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && phase !== 'uploading') setDialogOpen(false)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [dialogOpen, phase])

  const previewSrc = resolveMediaUrl(value)

  async function handleFile(file) {
    if (!file) return
    setError('')

    if (!isAllowedImage(file)) {
      setError('Please upload a JPG, PNG, WEBP, GIF, or SVG file.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('File must be 10 MB or smaller.')
      return
    }

    setPhase('uploading')
    setProgress(8)
    setFileName(file.name)

    const tick = window.setInterval(() => {
      setProgress((p) => (p < 88 ? p + 7 : p))
    }, 120)

    try {
      const url = await uploadCmsMedia(file, folder)
      setProgress(100)
      setPhase('ready')
      onChange?.(url)
      if (!altValue && onAltChange) {
        const base = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
        onAltChange(base)
      }
      window.setTimeout(() => {
        setDialogOpen(false)
        setPhase('idle')
        setProgress(0)
      }, 350)
    } catch (err) {
      setPhase('idle')
      setProgress(0)
      setFileName('')
      setError(
        err?.message || 'The file could not be uploaded. Please try again.',
      )
    } finally {
      window.clearInterval(tick)
    }
  }

  function openPicker() {
    if (phase === 'uploading') return
    fileInputRef.current?.click()
  }

  function openDialog() {
    setError('')
    setPhase('idle')
    setProgress(0)
    setIsDragging(false)
    setDialogOpen(true)
  }

  function closeDialog() {
    if (phase === 'uploading') return
    setDialogOpen(false)
    setError('')
    setIsDragging(false)
  }

  const dialog =
    mounted && dialogOpen
      ? createPortal(
          <div className="cms-image-field__dialog-root" role="presentation">
            <button
              type="button"
              className="cms-image-field__dialog-backdrop"
              aria-label="Close upload dialog"
              onClick={closeDialog}
            />
            <div
              className="cms-image-field__dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${id}-dialog-title`}
            >
              <div className="cms-image-field__dialog-head">
                <h3 id={`${id}-dialog-title`} className="cms-image-field__dialog-title">
                  Upload {label.toLowerCase()}
                </h3>
                <DialogCloseButton
                  className="cms-image-field__dialog-close"
                  disabled={phase === 'uploading'}
                  onClick={closeDialog}
                />
              </div>

              <div
                role="button"
                tabIndex={phase === 'uploading' ? -1 : 0}
                className={`cms-image-field__dropzone${isDragging ? ' is-dragging' : ''}${
                  phase === 'uploading' ? ' is-uploading' : ''
                }`}
                aria-labelledby={`${id}-title`}
                aria-describedby={`${id}-hint ${id}-types`}
                aria-busy={phase === 'uploading'}
                onClick={openPicker}
                onKeyDown={(e) => {
                  if (phase === 'uploading') return
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openPicker()
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (phase !== 'uploading') setIsDragging(true)
                }}
                onDragEnter={(e) => {
                  e.preventDefault()
                  if (phase !== 'uploading') setIsDragging(true)
                }}
                onDragLeave={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setIsDragging(false)
                  if (phase === 'uploading') return
                  handleFile(e.dataTransfer.files?.[0])
                }}
              >
                {phase === 'uploading' ? (
                  <>
                    <UploadProgressArt progress={progress} />
                    <div className="cms-image-field__drop-copy">
                      <p id={`${id}-title`} className="cms-image-field__drop-title">
                        Uploading your image…
                      </p>
                      <p id={`${id}-hint`} className="cms-image-field__drop-text">
                        Please wait while we save the file.
                      </p>
                      <p id={`${id}-types`} className="cms-image-field__drop-types">
                        JPG, PNG, WEBP, GIF, SVG (max 10MB)
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <UploadFolderArt />
                    <div className="cms-image-field__drop-copy">
                      <p id={`${id}-title`} className="cms-image-field__drop-title">
                        Drop or select file to Upload
                      </p>
                      <p id={`${id}-hint`} className="cms-image-field__drop-text">
                        Drop files here or click to{' '}
                        <span className="cms-image-field__drop-browse">browse</span> through
                        your machine.
                      </p>
                      <p id={`${id}-types`} className="cms-image-field__drop-types">
                        JPG, PNG, WEBP, GIF, SVG (max 10MB)
                      </p>
                      {fileName ? (
                        <p className="cms-image-field__drop-selected" title={fileName}>
                          {fileName}
                        </p>
                      ) : null}
                    </div>
                  </>
                )}
              </div>

              {error ? <p className="cms-image-field__error">{error}</p> : null}

              <input
                ref={fileInputRef}
                className="cms-image-field__file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,.jpg,.jpeg,.png,.webp,.gif,.svg"
                onChange={(e) => {
                  handleFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </div>
          </div>,
          document.body
        )
      : null

  return (
    <div className="cms-image-field">
      <div className="cms-image-field__head">
        <span className="cms-image-field__heading">{label}</span>
        <div className="cms-image-field__options" role="tablist" aria-label={`${label} source`}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'url'}
            className={`cms-image-field__option${mode === 'url' ? ' is-active' : ''}`}
            onClick={() => setMode('url')}
          >
            Image URL
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'upload'}
            className={`cms-image-field__option${mode === 'upload' ? ' is-active' : ''}`}
            onClick={() => setMode('upload')}
          >
            Upload file
          </button>
        </div>
      </div>

      {mode === 'url' ? (
        <div className="cms-image-field__panel" role="tabpanel">
          <FieldLike label={`${label} URL`} value={value}>
            <input
              className="cms-home__input"
              value={value ?? ''}
              placeholder=" "
              onChange={(e) => onChange?.(e.target.value)}
            />
          </FieldLike>
        </div>
      ) : (
        <div className="cms-image-field__panel" role="tabpanel">
          <div className="cms-image-field__summary">
            {previewSrc ? (
              <img className="cms-image-field__thumb" src={previewSrc} alt="" />
            ) : (
              <span className="cms-image-field__thumb-empty" aria-hidden="true">
                <AppIcon icon="lucide:image" size={18} />
              </span>
            )}
            <div className="cms-image-field__summary-copy">
              <p className="cms-image-field__summary-title">
                {previewSrc ? 'Image ready' : 'No image uploaded'}
              </p>
              <p className="cms-image-field__summary-text">
                {previewSrc
                  ? 'Replace this image with a new upload.'
                  : 'Open the upload dialog to add an image file.'}
              </p>
            </div>
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary cms-image-field__open-btn"
              onClick={openDialog}
            >
              <span>{previewSrc ? 'Replace image' : 'Upload image'}</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {showAlt && onAltChange ? (
        <FieldLike label={`${label} alt`} value={altValue}>
          <input
            className="cms-home__input"
            value={altValue ?? ''}
            placeholder=" "
            onChange={(e) => onAltChange(e.target.value)}
          />
        </FieldLike>
      ) : null}

      {dialog}
    </div>
  )
}
