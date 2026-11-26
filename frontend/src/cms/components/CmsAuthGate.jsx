'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  clearCmsAuth,
  getCmsUser,
  isCmsAuthenticated,
  setCmsApiKeySession,
  setCmsTokenSession,
} from '../lib/cmsAuth'
import '../styles/CmsHome.css'
import '../styles/CmsAuth.css'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export default function CmsAuthGate({ children }) {
  const [ready, setReady] = useState(false)
  const [authed, setAuthed] = useState(false)
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const ok = isCmsAuthenticated()
    setAuthed(ok)
    setUser(getCmsUser())
    setReady(true)
  }, [])

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { data } = await axios.post(`${API_BASE}/auth/login`, {
        email: email.trim(),
        password,
      })
      if (!data?.token) {
        throw new Error('Login did not return a token')
      }
      setCmsTokenSession(data.token, data.user)
      setUser(data.user || null)
      setAuthed(true)
      setPassword('')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleApiKey(event) {
    event.preventDefault()
    setError('')
    const key = apiKey.trim()
    if (!key) {
      setError('Enter the CMS API key.')
      return
    }
    setBusy(true)
    try {
      await axios.get(`${API_BASE}/media`, {
        params: { page: 1, limit: 1 },
        headers: { 'X-CMS-Key': key },
        timeout: 15000,
      })
      setCmsApiKeySession(key)
      setUser({ role: 'editor', via: 'cms-key' })
      setAuthed(true)
      setApiKey('')
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Invalid CMS API key or API unavailable',
      )
    } finally {
      setBusy(false)
    }
  }

  function handleLogout() {
    clearCmsAuth()
    setAuthed(false)
    setUser(null)
    setEmail('')
    setPassword('')
    setApiKey('')
  }

  if (!ready) {
    return (
      <div className="cms-auth">
        <p className="cms-home__status">Checking CMS access…</p>
      </div>
    )
  }

  if (!authed) {
    return (
      <div className="cms-auth">
        <div className="cms-auth__card">
          <h1 className="cms-auth__title">Bladefin CMS</h1>
          <p className="cms-auth__intro">
            Sign in with an admin/editor account, or unlock this session with the
            shared CMS API key.
          </p>

          <div className="cms-auth__mode" role="tablist" aria-label="Sign-in method">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`cms-auth__mode-btn${mode === 'login' ? ' is-active' : ''}`}
              onClick={() => {
                setMode('login')
                setError('')
              }}
            >
              Email login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'key'}
              className={`cms-auth__mode-btn${mode === 'key' ? ' is-active' : ''}`}
              onClick={() => {
                setMode('key')
                setError('')
              }}
            >
              API key
            </button>
          </div>

          {mode === 'login' ? (
            <form className="cms-auth__form" onSubmit={handleLogin}>
              <label
                className={`cms-home__field cms-home__field--full${
                  email ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  type="email"
                  autoComplete="username"
                  value={email}
                  placeholder=" "
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <span className="cms-home__label">Email</span>
              </label>
              <label
                className={`cms-home__field cms-home__field--full${
                  password ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  placeholder=" "
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <span className="cms-home__label">Password</span>
              </label>
              {error ? <p className="cms-home__status is-error">{error}</p> : null}
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary"
                disabled={busy}
              >
                <span>{busy ? 'Signing in…' : 'Sign in'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </form>
          ) : (
            <form className="cms-auth__form" onSubmit={handleApiKey}>
              <label
                className={`cms-home__field cms-home__field--full${
                  apiKey ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  placeholder=" "
                  onChange={(e) => setApiKey(e.target.value)}
                  required
                />
                <span className="cms-home__label">CMS API key</span>
              </label>
              <p className="cms-auth__hint">
                Matches the backend <code>CMS_API_KEY</code>. Stored in this browser
                session only.
              </p>
              {error ? <p className="cms-home__status is-error">{error}</p> : null}
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary"
                disabled={busy}
              >
                <span>{busy ? 'Checking…' : 'Unlock CMS'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      {children}
      <div className="cms-auth__session">
        <span className="cms-auth__session-label">
          {user?.email || (user?.via === 'cms-key' ? 'API key session' : 'CMS session')}
        </span>
        <button type="button" className="cms-home__ghost-btn" onClick={handleLogout}>
          Sign out
        </button>
      </div>
    </>
  )
}
