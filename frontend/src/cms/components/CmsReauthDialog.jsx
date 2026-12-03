'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import AppIcon from '../../components/AppIcon'
import DialogCloseButton from '../../components/DialogCloseButton'
import cmsAxios from '../../store/api/cmsAxios'
import { setReauthUntil } from '../lib/cmsSession'
import '../styles/CmsHome.css'
import '../styles/CmsRbac.css'
import '../../styles/DialogCloseButton.css'

/**
 * Step-up password dialog — same chrome as CmsConfirmDialog / Staff modals.
 */
export default function CmsReauthDialog({
  open,
  title = 'Confirm it’s you',
  description = 'This action is sensitive. Enter your password to continue.',
  onCancel,
  onSuccess,
}) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null
  if (typeof document === 'undefined') return null

  async function handleSubmit(event) {
    event.preventDefault()
    if (!password.trim()) {
      setError('Password is required.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { data } = await cmsAxios.post('/auth/reauth', {
        password: password.trim(),
      })
      const expiresAt = data?.expiresAt || Date.now() + (data?.expiresInMs || 0)
      setReauthUntil(expiresAt)
      setPassword('')
      onSuccess?.(data)
    } catch (err) {
      setError(err.message || 'Password is incorrect.')
    } finally {
      setBusy(false)
    }
  }

  function handleCancel() {
    if (busy) return
    setPassword('')
    setError('')
    onCancel?.()
  }

  return createPortal(
    <div
      className="cms-rbac__modal-root cms-rbac__modal-root--reauth"
      role="dialog"
      aria-modal="true"
    >
      <form className="cms-rbac__modal" noValidate onSubmit={handleSubmit}>
        <div className="cms-rbac__modal-head">
          <div>
            <h2 className="cms-rbac__modal-title">{title}</h2>
            {description ? (
              <p className="cms-rbac__modal-sub">{description}</p>
            ) : null}
          </div>
          <DialogCloseButton
            className="cms-rbac__modal-close"
            label="Close"
            onClick={handleCancel}
            disabled={busy}
          />
        </div>

        <label className={`cms-home__field${password ? ' is-filled' : ''}`}>
          <input
            className="cms-home__input"
            type="password"
            autoComplete="current-password"
            value={password}
            placeholder=" "
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            disabled={busy}
          />
          <span className="cms-home__label">Password</span>
        </label>

        {error ? (
          <p className="cms-home__status is-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="cms-rbac__modal-actions">
          <button
            type="button"
            className="cms-home__ghost-btn is-cancel cms-rbac__action-btn"
            onClick={handleCancel}
            disabled={busy}
          >
            <span>Cancel</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:x" size={13} />
            </span>
          </button>
          <button
            type="submit"
            className="cms-shell__btn cms-shell__btn--primary cms-rbac__action-btn"
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? (
              <span className="cms-rbac__btn-spinner" aria-hidden="true">
                <AppIcon
                  icon="lucide:loader-circle"
                  size={16}
                  className="cms-rbac__btn-spinner-icon"
                />
              </span>
            ) : null}
            <span>{busy ? 'Verifying…' : 'Confirm'}</span>
            {!busy ? (
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <AppIcon icon="lucide:shield-check" size={13} />
              </span>
            ) : null}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
