'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import axios from 'axios'
import AppIcon from '../../components/AppIcon'
import {
  clearCmsAuth,
  cmsCanAccessModule,
  getCmsPermissions,
  getCmsToken,
  getCmsUser,
  isCmsAuthenticated,
  setCmsApiKeySession,
  setCmsTokenSession,
  setCmsUser,
} from '../lib/cmsAuth'
import {
  getFirstAllowedHref,
  getRequiredModuleForPath,
} from '../config/nav'
import { CMS_DEMO_ACCOUNTS } from '../config/demoAccounts'
import { getApiBaseUrl } from '../../lib/apiBase'
import '../styles/CmsHome.css'
import '../styles/CmsAuth.css'

const HR_PRIMARY = '/images/careers/hr-handshake.jpg'
const HR_SECONDARY = '/images/careers/hr-interview.jpg'

function modeFromPath(pathname, searchParams) {
  if (pathname?.startsWith('/cms/change-password')) return 'change'
  if (pathname?.startsWith('/cms/activate')) return 'activate'
  if (pathname?.startsWith('/cms/forgot-password')) return 'forgot'
  if (pathname?.startsWith('/cms/reset-password')) return 'forgot'
  if (searchParams?.get('token')) return 'forgot'
  return 'login'
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  required = true,
  minLength,
  show,
  onToggleShow,
  toggleVisible = true,
}) {
  return (
    <label
      className={`cms-home__field cms-home__field--full cms-auth__password-field${
        value ? ' is-filled' : ''
      }`}
    >
      <input
        id={id}
        className="cms-home__input"
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        placeholder=" "
        onChange={(e) => onChange(e.target.value)}
        required={required}
        minLength={minLength}
      />
      <span className="cms-home__label">{label}</span>
      {toggleVisible ? (
        <button
          type="button"
          className="cms-auth__eye"
          aria-label={show ? 'Hide password' : 'Show password'}
          onClick={onToggleShow}
        >
          <AppIcon icon={show ? 'lucide:eye-off' : 'lucide:eye'} size={16} />
        </button>
      ) : null}
    </label>
  )
}

function AuthSteps({ steps, activeIndex }) {
  return (
    <div className="cms-auth__steps" aria-label="Progress">
      {steps.map((step, index) => (
        <div key={step.id} className="cms-auth__step-wrap" style={{ display: 'contents' }}>
          <div
            className={`cms-auth__step${
              index === activeIndex ? ' is-active' : ''
            }${index < activeIndex ? ' is-done' : ''}`}
          >
            <span className="cms-auth__step-icon" aria-hidden="true">
              <AppIcon icon={step.icon} size={14} />
            </span>
            <span className="cms-auth__step-label">{step.label}</span>
          </div>
          {index < steps.length - 1 ? (
            <span className="cms-auth__step-line" aria-hidden="true" />
          ) : null}
        </div>
      ))}
    </div>
  )
}

function AuthShell({
  badge,
  introTitle,
  introText,
  caption,
  formTitle,
  formText,
  formIcon,
  onBack,
  children,
}) {
  return (
    <div className="cms-auth">
      <div className="cms-auth__panel">
        <div className="cms-auth__shell">
          <aside className="cms-auth__intro">
            <div className="cms-auth__badge-wrap">
              <span className="cms-auth__badge">{badge}</span>
            </div>
            <h1 className="cms-auth__intro-title">{introTitle}</h1>
            <p className="cms-auth__intro-text">{introText}</p>
            <div className="cms-auth__stage" aria-hidden="true">
              <span className="cms-auth__stage-glow" />
              <figure className="cms-auth__shot cms-auth__shot--primary">
                <span className="cms-auth__shot-border" />
                <div className="cms-auth__shot-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="cms-auth__shot-image"
                    src={HR_PRIMARY}
                    alt=""
                  />
                </div>
              </figure>
              <figure className="cms-auth__shot cms-auth__shot--secondary">
                <span className="cms-auth__shot-border" />
                <div className="cms-auth__shot-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="cms-auth__shot-image"
                    src={HR_SECONDARY}
                    alt=""
                  />
                </div>
              </figure>
            </div>
            <p className="cms-auth__photos-caption">{caption}</p>
          </aside>

          <div className="cms-auth__form-col">
            {onBack ? (
              <button type="button" className="cms-auth__back" onClick={onBack}>
                <AppIcon icon="lucide:arrow-left" size={16} />
                Back
              </button>
            ) : null}
            <div
              className={`cms-auth__form-head${
                formIcon ? ' cms-auth__form-head--with-icon' : ''
              }`}
            >
              {formIcon ? (
                <span className="cms-auth__change-icon" aria-hidden="true">
                  <AppIcon icon={formIcon} size={20} />
                </span>
              ) : null}
              <div className="cms-auth__form-head-copy">
                <h2 className="cms-auth__form-title">{formTitle}</h2>
                {formText ? (
                  <p className="cms-auth__form-text">{formText}</p>
                ) : null}
              </div>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

const FORGOT_STEPS = [
  { id: 'email', label: 'Email', icon: 'lucide:mail' },
  { id: 'verify', label: 'Verify', icon: 'lucide:shield-check' },
  { id: 'reset', label: 'Reset', icon: 'lucide:key-round' },
]

const ACTIVATE_STEPS = [
  { id: 'otp', label: 'Verify', icon: 'lucide:shield-check' },
  { id: 'credentials', label: 'Sign in', icon: 'lucide:key-round' },
]

export default function CmsAuthGate({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const resetTokenFromUrl = searchParams?.get('token') || ''
  const emailFromUrl = searchParams?.get('email') || ''
  const stepFromUrl = searchParams?.get('step') || ''

  const [ready, setReady] = useState(false)
  const [authed, setAuthed] = useState(false)
  const [mode, setMode] = useState(() => modeFromPath(pathname, searchParams))
  const [forgotStep, setForgotStep] = useState(() => {
    if (resetTokenFromUrl) return 2
    if (stepFromUrl === 'verify' || stepFromUrl === 'reset') return 1
    return 0
  })
  const [activateStep, setActivateStep] = useState(0)
  const [email, setEmail] = useState(emailFromUrl)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [resetTicket, setResetTicket] = useState('')
  const [activateTicket, setActivateTicket] = useState('')
  const [legacyToken, setLegacyToken] = useState(resetTokenFromUrl)
  const [apiKey, setApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [showCurrent, setShowCurrent] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [otpExpired, setOtpExpired] = useState(false)
  const [user, setUser] = useState(null)
  const [demoAccounts, setDemoAccounts] = useState(CMS_DEMO_ACCOUNTS)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { data } = await axios.get(`${getApiBaseUrl()}/auth/demo-accounts`, {
          timeout: 10000,
        })
        if (!cancelled && Array.isArray(data?.data) && data.data.length) {
          setDemoAccounts(data.data)
        }
      } catch {
        // Keep local CMS_DEMO_ACCOUNTS fallback
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const refreshSession = useCallback(async () => {
    if (!isCmsAuthenticated()) {
      setAuthed(false)
      setUser(null)
      return false
    }

    const token = getCmsToken()
    if (token) {
      try {
        const { data } = await axios.get(`${getApiBaseUrl()}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000,
        })
        if (data?.user) {
          setCmsUser(data.user)
          setUser(data.user)
          setAuthed(true)
          return true
        }
      } catch {
        clearCmsAuth()
        setAuthed(false)
        setUser(null)
        return false
      }
    }

    const cached = getCmsUser()
    setUser(cached)
    setAuthed(true)
    return true
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      await refreshSession()
      if (!cancelled) setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [refreshSession])

  useEffect(() => {
    const nextMode = modeFromPath(pathname, searchParams)
    setMode(nextMode)
    if (emailFromUrl) setEmail(emailFromUrl)
    if (resetTokenFromUrl) {
      setLegacyToken(resetTokenFromUrl)
      setForgotStep(2)
    } else if (nextMode === 'forgot' && stepFromUrl === 'verify') {
      setForgotStep(1)
    }
  }, [pathname, searchParams, resetTokenFromUrl, emailFromUrl, stepFromUrl])

  useEffect(() => {
    function onExpired() {
      clearCmsAuth()
      setAuthed(false)
      setUser(null)
      setMode('login')
      setError('Session expired. Please sign in again.')
    }
    window.addEventListener('cms:auth-expired', onExpired)
    return () => window.removeEventListener('cms:auth-expired', onExpired)
  }, [])

  const requiredModule = useMemo(
    () => getRequiredModuleForPath(pathname),
    [pathname],
  )

  const allowedForRoute = useMemo(() => {
    if (!authed) return true
    // null = unrestricted (e.g. change-password)
    if (requiredModule === null) return true
    // Unknown CMS path — block everyone except Administrator
    if (requiredModule === '__denied__') {
      return user?.role === 'admin' || cmsCanAccessModule('roles', user)
    }
    return cmsCanAccessModule(requiredModule, user)
  }, [authed, requiredModule, user])

  const homeHref = useMemo(
    () => getFirstAllowedHref(getCmsPermissions(user), undefined),
    [user],
  )

  function goLogin() {
    setMode('login')
    setError('')
    setInfo('')
    setOtp('')
    setPassword('')
    setConfirmPassword('')
    setCurrentPassword('')
    setForgotStep(0)
    setActivateStep(0)
    setOtpExpired(false)
    router.replace('/cms')
  }

  function goDashboard() {
    setError('')
    setInfo('')
    setPassword('')
    setConfirmPassword('')
    setCurrentPassword('')
    router.replace(getFirstAllowedHref(getCmsPermissions(getCmsUser())))
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    if (password.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }
    const token = getCmsToken()
    if (!token) {
      setError('Sign in with a CMS account to change your password.')
      return
    }
    setBusy(true)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/change-password`,
        { currentPassword, newPassword: password },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setInfo(data?.message || 'Password updated successfully.')
      setCurrentPassword('')
      setPassword('')
      setConfirmPassword('')
      setTimeout(
        () => router.replace(getFirstAllowedHref(getCmsPermissions(getCmsUser()))),
        1000,
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Could not update password',
      )
    } finally {
      setBusy(false)
    }
  }

  function fillDemo(account) {
    setEmail(account.email)
    setPassword(account.password)
    setError('')
    setInfo(`Filled ${account.label} demo credentials.`)
  }

  function enterCms(nextUser) {
    setUser(nextUser || null)
    setAuthed(true)
    router.replace(getFirstAllowedHref(getCmsPermissions(nextUser)))
  }

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      const { data } = await axios.post(`${getApiBaseUrl()}/auth/login`, {
        email: email.trim(),
        password,
      })
      if (!data?.token) throw new Error('Login did not return a token')
      setCmsTokenSession(data.token, data.user)
      setPassword('')
      enterCms(data.user)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleForgotEmail(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/forgot-password`,
        { email: email.trim() },
      )
      setInfo(
        data?.message ||
          'If an account exists for that email, a verification code has been sent.',
      )
      setForgotStep(1)
      router.replace(
        `/cms/forgot-password?email=${encodeURIComponent(email.trim())}&step=verify`,
      )
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Could not send code',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyResetOtp(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/verify-reset-otp`,
        { email: email.trim(), otp: otp.trim() },
      )
      setResetTicket(data.resetTicket || '')
      setInfo(data?.message || 'Code verified.')
      setForgotStep(2)
    } catch (err) {
      if (err.response?.data?.expired) setOtpExpired(true)
      setError(
        err.response?.data?.message || err.message || 'Could not verify code',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleResendResetOtp() {
    setError('')
    setInfo('')
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/resend-reset-otp`,
        { email: email.trim() },
      )
      setOtp('')
      setInfo(
        data?.message ||
          'If an account exists for that email, a new code has been sent.',
      )
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Could not resend code',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const body = legacyToken
        ? { token: legacyToken.trim(), password }
        : { resetTicket, password }
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/reset-password`,
        body,
      )
      if (data?.token) {
        setCmsTokenSession(data.token, data.user)
        setPassword('')
        setConfirmPassword('')
        enterCms(data.user)
      } else {
        setInfo(data?.message || 'Password updated. You can sign in now.')
        goLogin()
      }
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Could not reset password',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyInviteOtp(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/verify-invite-otp`,
        { email: email.trim(), otp: otp.trim() },
      )
      setActivateTicket(data.activateTicket || '')
      setInfo(data?.message || 'Code verified.')
      setActivateStep(1)
    } catch (err) {
      if (err.response?.data?.expired) setOtpExpired(true)
      setError(
        err.response?.data?.message || err.message || 'Could not verify code',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleResendInviteOtp() {
    setError('')
    setInfo('')
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/resend-invite-otp`,
        { email: email.trim() },
      )
      setOtp('')
      setInfo(
        data?.message ||
          'If an unactivated account exists, a new code has been sent.',
      )
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Could not resend code',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleActivateInvite(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/activate-invite`,
        { activateTicket, password },
      )
      if (!data?.token) throw new Error('Activation did not return a token')
      setCmsTokenSession(data.token, data.user)
      setPassword('')
      setConfirmPassword('')
      enterCms(data.user)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Could not activate account',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleApiKey(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    const key = apiKey.trim()
    if (!key) {
      setError('Enter the CMS API key.')
      return
    }
    setBusy(true)
    try {
      await axios.get(`${getApiBaseUrl()}/media`, {
        params: { page: 1, limit: 1 },
        headers: { 'X-CMS-Key': key },
        timeout: 15000,
      })
      const stubUser = {
        role: 'editor',
        roleName: 'API key session',
        via: 'cms-key',
        permissions: [
          'dashboard.read',
          'home.read',
          'home.write',
          'home.execute',
          'about.read',
          'about.write',
          'about.execute',
          'work.read',
          'work.write',
          'work.execute',
          'industries.read',
          'industries.write',
          'industries.execute',
          'contact.read',
          'contact.write',
          'contact.execute',
          'careers.read',
          'careers.write',
          'careers.execute',
          'services.read',
          'services.write',
          'services.execute',
          'jobs.read',
          'jobs.write',
          'jobs.execute',
          'legal.read',
          'legal.write',
          'legal.execute',
          'leads.read',
          'leads.write',
          'applications.read',
          'applications.write',
          'media.read',
          'media.write',
          'media.execute',
        ],
      }
      setCmsApiKeySession(key, stubUser)
      setApiKey('')
      enterCms(stubUser)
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
    setConfirmPassword('')
    setApiKey('')
    setMode('login')
    setError('')
    setInfo('')
  }

  if (!ready) {
    return (
      <div className="cms-auth">
        <p className="cms-home__status">Checking CMS access…</p>
      </div>
    )
  }

  // Authenticated change-password: reuse login shell, hide sign-in form.
  if (authed && mode === 'change') {
    return (
      <AuthShell
        badge="CMS"
        introTitle="Update password"
        introText="Keep your CMS account secure by choosing a strong password you have not used elsewhere."
        caption="Signed-in staff can update credentials without leaving the auth screen."
        formTitle="Update password"
        formText="Enter your current password and choose a new one."
        formIcon="lucide:key-round"
        onBack={goDashboard}
      >
        <form className="cms-auth__form" onSubmit={handleChangePassword}>
          <PasswordField
            id="current-password"
            label="Current password"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
            show={showCurrent}
            onToggleShow={() => setShowCurrent((v) => !v)}
          />
          <PasswordField
            id="new-password"
            label="New password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            minLength={8}
            show={showPassword}
            onToggleShow={() => setShowPassword((v) => !v)}
          />
          <PasswordField
            id="confirm-new-password"
            label="Confirm new password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            minLength={8}
            show={showConfirm}
            onToggleShow={() => setShowConfirm((v) => !v)}
          />
          {error ? <p className="cms-home__status is-error">{error}</p> : null}
          {info ? <p className="cms-home__status">{info}</p> : null}
          <button
            type="submit"
            className="cms-shell__btn cms-shell__btn--primary cms-auth__submit"
            disabled={busy}
          >
            <span>{busy ? 'Updating…' : 'Change password'}</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <span className="cms-shell__btn-arrow">→</span>
            </span>
          </button>
        </form>
      </AuthShell>
    )
  }

  if (!authed) {
    if (mode === 'forgot') {
      return (
        <AuthShell
          badge="CMS"
          introTitle="Reset password"
          introText="Verify your email with a one-time code, then choose a new password for your CMS account."
          caption="Secure access for Bladefin CMS roles and staff."
          formTitle={
            forgotStep === 0
              ? 'Reset password'
              : forgotStep === 1
                ? 'Enter verification code'
                : 'Choose a new password'
          }
          formText={
            forgotStep === 0
              ? "Enter your email and we'll send you a verification code."
              : forgotStep === 1
                ? `We sent a 6-digit code to ${email || 'your email'}. It expires in 30 minutes.`
                : 'Enter and confirm your new password to finish.'
          }
          onBack={
            forgotStep === 0
              ? goLogin
              : () => {
                  setForgotStep((s) => Math.max(0, s - 1))
                  setError('')
                }
          }
        >
          <AuthSteps steps={FORGOT_STEPS} activeIndex={forgotStep} />

          {forgotStep === 0 ? (
            <form className="cms-auth__form" onSubmit={handleForgotEmail}>
              <label
                className={`cms-home__field cms-home__field--full${
                  email ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  placeholder=" "
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <span className="cms-home__label">Email</span>
              </label>
              {error ? <p className="cms-home__status is-error">{error}</p> : null}
              {info ? <p className="cms-home__status">{info}</p> : null}
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary cms-auth__submit"
                disabled={busy}
              >
                <span>{busy ? 'Sending…' : 'Send verification code'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </form>
          ) : null}

          {forgotStep === 1 ? (
            <form className="cms-auth__form" onSubmit={handleVerifyResetOtp}>
              <label
                className={`cms-home__field cms-home__field--full${
                  otp ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  placeholder=" "
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  required
                  minLength={6}
                  maxLength={6}
                />
                <span className="cms-home__label">Verification code</span>
              </label>
              {otpExpired ? (
                <p className="cms-auth__hint">
                  Code expired.{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendResetOtp}
                    disabled={busy}
                  >
                    Resend new OTP
                  </button>
                </p>
              ) : (
                <p className="cms-auth__hint">
                  Didn’t get it?{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendResetOtp}
                    disabled={busy}
                  >
                    Resend code
                  </button>
                </p>
              )}
              {error ? <p className="cms-home__status is-error">{error}</p> : null}
              {info ? <p className="cms-home__status">{info}</p> : null}
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary cms-auth__submit"
                disabled={busy || otp.length !== 6}
              >
                <span>{busy ? 'Verifying…' : 'Verify code'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </form>
          ) : null}

          {forgotStep === 2 ? (
            <form className="cms-auth__form" onSubmit={handleResetPassword}>
              <PasswordField
                id="reset-password"
                label="New password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                minLength={8}
                show={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
              />
              <PasswordField
                id="reset-confirm"
                label="Confirm new password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                minLength={8}
                show={showConfirm}
                onToggleShow={() => setShowConfirm((v) => !v)}
              />
              {error ? <p className="cms-home__status is-error">{error}</p> : null}
              {info ? <p className="cms-home__status">{info}</p> : null}
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary cms-auth__submit"
                disabled={busy}
              >
                <span>{busy ? 'Updating…' : 'Update password'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </form>
          ) : null}
        </AuthShell>
      )
    }

    if (mode === 'activate') {
      return (
        <AuthShell
          badge="CMS"
          introTitle="Activate account"
          introText="Enter the OTP from your invite email, then set the credentials you’ll use to sign in."
          caption="Staff invites expire after 30 minutes — you can resend a new code anytime."
          formTitle={
            activateStep === 0 ? 'Enter verification code' : 'Set sign-in credentials'
          }
          formText={
            activateStep === 0
              ? `Check ${email || 'your email'} for a 6-digit code (valid 30 minutes).`
              : 'Choose a password (min 8 characters) to finish activation and open the dashboard.'
          }
          onBack={activateStep === 0 ? goLogin : () => setActivateStep(0)}
        >
          <AuthSteps steps={ACTIVATE_STEPS} activeIndex={activateStep} />

          {activateStep === 0 ? (
            <form className="cms-auth__form" onSubmit={handleVerifyInviteOtp}>
              <label
                className={`cms-home__field cms-home__field--full${
                  email ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  placeholder=" "
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <span className="cms-home__label">Email</span>
              </label>
              <label
                className={`cms-home__field cms-home__field--full${
                  otp ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  placeholder=" "
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  required
                  minLength={6}
                  maxLength={6}
                />
                <span className="cms-home__label">OTP code</span>
              </label>
              {otpExpired ? (
                <p className="cms-auth__hint">
                  OTP expired.{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendInviteOtp}
                    disabled={busy}
                  >
                    Resend new OTP
                  </button>
                </p>
              ) : (
                <p className="cms-auth__hint">
                  Need a new code?{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendInviteOtp}
                    disabled={busy}
                  >
                    Resend OTP
                  </button>
                </p>
              )}
              {error ? <p className="cms-home__status is-error">{error}</p> : null}
              {info ? <p className="cms-home__status">{info}</p> : null}
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary cms-auth__submit"
                disabled={busy || otp.length !== 6}
              >
                <span>{busy ? 'Verifying…' : 'Verify OTP'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </form>
          ) : (
            <form className="cms-auth__form" onSubmit={handleActivateInvite}>
              <label
                className={`cms-home__field cms-home__field--full is-filled`}
              >
                <input
                  className="cms-home__input"
                  type="email"
                  value={email}
                  readOnly
                  placeholder=" "
                />
                <span className="cms-home__label">Email</span>
              </label>
              <PasswordField
                id="activate-password"
                label="Password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                minLength={8}
                show={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
              />
              <PasswordField
                id="activate-confirm"
                label="Confirm password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                minLength={8}
                show={showConfirm}
                onToggleShow={() => setShowConfirm((v) => !v)}
              />
              {error ? <p className="cms-home__status is-error">{error}</p> : null}
              {info ? <p className="cms-home__status">{info}</p> : null}
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary cms-auth__submit"
                disabled={busy}
              >
                <span>{busy ? 'Activating…' : 'Activate & sign in'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </form>
          )}
        </AuthShell>
      )
    }

    return (
      <AuthShell
        badge="CMS"
        introTitle="Sign in"
        introText="Access the Bladefin content management system with your staff account credentials."
        caption="Human-led delivery for Dynamics, Salesforce, Power Platform, and cloud roles."
        formTitle="Sign in"
        formText="Enter your email and password. Fields marked are required."
      >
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
          <PasswordField
            id="login-password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            show={showPassword}
            onToggleShow={() => setShowPassword((v) => !v)}
          />
          {error ? <p className="cms-home__status is-error">{error}</p> : null}
          {info ? <p className="cms-home__status">{info}</p> : null}
          <button
            type="submit"
            className="cms-shell__btn cms-shell__btn--primary cms-auth__submit"
            disabled={busy}
          >
            <span>{busy ? 'Signing in…' : 'Sign in'}</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <span className="cms-shell__btn-arrow">→</span>
            </span>
          </button>
          <div className="cms-auth__links">
            <button
              type="button"
              className="cms-auth__link"
              onClick={() => {
                setMode('forgot')
                setForgotStep(0)
                setError('')
                setInfo('')
                router.push('/cms/forgot-password')
              }}
            >
              Forgot password?
            </button>
            <button
              type="button"
              className="cms-auth__link"
              onClick={() => {
                setShowApiKey((v) => !v)
                setError('')
                setInfo('')
              }}
            >
              {showApiKey ? 'Hide API key' : 'Use API key'}
            </button>
          </div>
        </form>

        {showApiKey ? (
          <form className="cms-auth__form" onSubmit={handleApiKey}>
            <PasswordField
              id="api-key"
              label="CMS API key"
              value={apiKey}
              onChange={setApiKey}
              autoComplete="off"
              show={false}
              toggleVisible={false}
            />
            <p className="cms-auth__hint">
              Break-glass unlock matching backend <code>CMS_API_KEY</code>.
            </p>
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
        ) : null}

        <div className="cms-auth__quick">
          <p className="cms-auth__quick-title">Quick fill demos</p>
          <div className="cms-auth__quick-grid">
            {demoAccounts.map((account) => (
              <button
                key={account.key}
                type="button"
                className="cms-auth__quick-card"
                style={{ '--quick-accent': account.accent }}
                onClick={() => fillDemo(account)}
              >
                <span className="cms-auth__quick-icon" aria-hidden="true">
                  <AppIcon icon={account.icon} size={14} />
                </span>
                <span className="cms-auth__quick-label">{account.label}</span>
                <span className="cms-auth__quick-hint">Click to fill</span>
                <span className="cms-auth__quick-accent" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </AuthShell>
    )
  }

  if (!allowedForRoute) {
    return (
      <>
        <div className="cms-auth">
          <div className="cms-auth__card">
            <h1 className="cms-auth__title">Access denied</h1>
            <p className="cms-auth__intro-plain">
              Your role does not include access to this area
              {requiredModule ? (
                <>
                  {' '}
                  (<code>{requiredModule}</code>)
                </>
              ) : null}
              .
            </p>
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={() => router.replace(homeHref)}
            >
              <span>Go to allowed page</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
          </div>
        </div>
        <div className="cms-auth__session">
          <span className="cms-auth__session-label">
            {user?.email || user?.roleName || 'CMS session'}
          </span>
          <button type="button" className="cms-home__ghost-btn" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </>
    )
  }

  return children
}
