'use client'

import { useState } from 'react'
import cmsAxios from '../../store/api/cmsAxios'
import { setReauthUntil } from '../lib/cmsSession'
import '../styles/CmsRbac.css'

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

  return (
    <div
      className="cms-rbac__modal-root cms-rbac__modal-root--reauth"
      role="dialog"
      aria-modal="true"
    >
      <form className="cms-rbac__modal" noValidate onSubmit={handleSubmit}>
        <div className="cms-rbac__modal-head">
          <div>
            <h2 className="cms-rbac__modal-title">{title}</h2>
            <p className="cms-rbac__modal-sub">{description}</p>
          </div>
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
            className="cms-home__ghost-btn"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="cms-shell__btn cms-shell__btn--primary"
            disabled={busy}
          >
            <span>{busy ? 'Verifying…' : 'Confirm'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
