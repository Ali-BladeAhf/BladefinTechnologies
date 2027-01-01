'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import axios from 'axios'
import AppIcon from '../../components/AppIcon'
import ParticlesBackground, {
  AppParticlesProvider,
} from '../../components/ParticlesBackground'
import {
  clearCmsAuth,
  cmsCanAccessModule,
  getCmsPermissions,
  getCmsRefreshToken,
  getCmsToken,
  getCmsUser,
  ensureCmsGateCookie,
  isCmsAuthenticated,
  setCmsTokenSession,
  setCmsUser,
} from '../lib/cmsAuth'
import {
  getFirstAllowedHref,
  getRequiredModuleForPath,
} from '../config/nav'
import { getApiBaseUrl } from '../../lib/apiBase'
import { assetSrc } from '../../lib/asset'
import { resolveMediaUrl } from '../../lib/mediaUrl'
import logoFallback from '../../assets/bladefin-logo.png'
import { useAppSelector } from '../../store/hooks'
import {
  selectSiteLogo,
  selectSiteName,
} from '../../store/slices/siteSettingsSlice'
import { useToast } from '../../components/toast/ToastProvider'
import { isValidEmail, toastIfInvalid } from '../../lib/formToast'
import CmsConfirmDialog from './CmsConfirmDialog'
import CmsSessionGuard from './CmsSessionGuard'
import CmsPreloader from './CmsPreloader'
import '../styles/CmsHome.css'
import '../styles/CmsAuth.css'

const HR_PRIMARY = '/images/careers/hr-handshake.jpg'
const HR_SECONDARY = '/images/careers/hr-interview.jpg'
const OTP_LENGTH = 6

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
      {steps.map((step, index) => {
        const done = index < activeIndex
        const active = index === activeIndex
        return (
          <div key={step.id} className="cms-auth__step-wrap" style={{ display: 'contents' }}>
            <div
              className={`cms-auth__step${active ? ' is-active' : ''}${
                done ? ' is-done' : ''
              }`}
            >
              <span className="cms-auth__step-icon" aria-hidden="true">
                <AppIcon
                  icon={done ? 'lucide:check' : step.icon}
                  size={14}
                />
              </span>
              <span className="cms-auth__step-label">{step.label}</span>
            </div>
            {index < steps.length - 1 ? (
              <span
                className={`cms-auth__step-line${
                  done ? ' is-done' : ''
                }`}
                aria-hidden="true"
              />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function OtpInput({ value, onChange, disabled = false, autoFocus = true }) {
  const inputsRef = useRef([])
  const digits = Array.from(
    { length: OTP_LENGTH },
    (_, index) => value[index] || '',
  )

  useEffect(() => {
    if (!autoFocus || disabled) return undefined
    const frame = window.requestAnimationFrame(() => {
      const current = String(value || '')
      const firstEmpty = current.length < OTP_LENGTH ? current.length : OTP_LENGTH - 1
      inputsRef.current[firstEmpty]?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
    // Focus once when the OTP step mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus, disabled])

  function commit(nextDigits) {
    onChange(nextDigits.join('').replace(/\D/g, '').slice(0, OTP_LENGTH))
  }

  function focusAt(index) {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index))
    inputsRef.current[clamped]?.focus()
    inputsRef.current[clamped]?.select?.()
  }

  function handleChange(index, raw) {
    const cleaned = String(raw || '').replace(/\D/g, '')
    if (!cleaned) {
      const next = [...digits]
      next[index] = ''
      commit(next)
      return
    }

    const chars = cleaned.slice(0, OTP_LENGTH - index).split('')
    const next = [...digits]
    chars.forEach((char, offset) => {
      next[index + offset] = char
    })
    commit(next)
    focusAt(index + chars.length)
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (digits[index]) {
        const next = [...digits]
        next[index] = ''
        commit(next)
        return
      }
      if (index > 0) {
        const next = [...digits]
        next[index - 1] = ''
        commit(next)
        focusAt(index - 1)
      }
      return
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusAt(index - 1)
      return
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusAt(index + 1)
    }
  }

  function handlePaste(event) {
    event.preventDefault()
    const pasted = String(event.clipboardData?.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH)
    if (!pasted) return
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] || '')
    commit(next)
    focusAt(Math.min(pasted.length, OTP_LENGTH - 1))
  }

  return (
    <div
      className="cms-auth__otp"
      role="group"
      aria-label="6-digit verification code"
    >
      <div className="cms-auth__otp-group">
        {digits.slice(0, 3).map((digit, index) => (
          <input
            key={`otp-${index}`}
            ref={(node) => {
              inputsRef.current[index] = node
            }}
            className="cms-auth__otp-cell"
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={digit}
            disabled={disabled}
            aria-label={`Digit ${index + 1}`}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={handlePaste}
            onFocus={(event) => event.target.select()}
          />
        ))}
      </div>
      <span className="cms-auth__otp-sep" aria-hidden="true">
        ·
      </span>
      <div className="cms-auth__otp-group">
        {digits.slice(3).map((digit, offset) => {
          const index = offset + 3
          return (
            <input
              key={`otp-${index}`}
              ref={(node) => {
                inputsRef.current[index] = node
              }}
              className="cms-auth__otp-cell"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={1}
              value={digit}
              disabled={disabled}
              aria-label={`Digit ${index + 1}`}
              onChange={(event) => handleChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              onFocus={(event) => event.target.select()}
            />
          )
        })}
      </div>
    </div>
  )
}

function AuthShell({
  badge,
  introTitleInk,
  introTitleAccent,
  caption,
  formText,
  formIcon,
  onBack,
  error,
  info,
  children,
}) {
  const siteName = useAppSelector(selectSiteName)
  const siteLogo = useAppSelector(selectSiteLogo)
  const logoSrc = resolveMediaUrl(siteLogo) || assetSrc(logoFallback)

  return (
    <CmsPreloader>
    <AppParticlesProvider>
      <div className="cms-auth">
        <ParticlesBackground
          id="cms-auth-particles"
          className="cms-auth__particles"
        />
        <div className="cms-auth__panel">
          <div className="cms-auth__shell">
            <aside className="cms-auth__intro">
              <div className="cms-auth__brand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="cms-auth__brand-logo"
                  src={logoSrc}
                  alt=""
                />
                <span className="cms-auth__brand-text">
                  <span className="cms-auth__brand-name">
                    {siteName || 'Bladefin'}
                  </span>
                  <span className="cms-auth__brand-tag">
                    Built to last, not just to ship
                  </span>
                </span>
              </div>
              <div className="cms-auth__badge-wrap">
                <span className="cms-auth__badge">{badge}</span>
              </div>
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
              <div className="cms-auth__form-head">
                {(onBack || formIcon) ? (
                  <div className="cms-auth__form-head-tools">
                    {onBack ? (
                      <button
                        type="button"
                        className="cms-auth__back-icon"
                        onClick={onBack}
                        aria-label="Go back"
                      >
                        <AppIcon icon="lucide:arrow-left" size={18} />
                      </button>
                    ) : null}
                    {formIcon ? (
                      <span className="cms-auth__change-icon" aria-hidden="true">
                        <AppIcon icon={formIcon} size={20} />
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <div className="cms-auth__form-head-copy">
                  <h1 className="cms-auth__intro-title">
                    <span className="cms-auth__intro-title-ink">
                      {introTitleInk}
                    </span>
                    <span className="cms-auth__intro-title-accent">
                      {introTitleAccent}
                    </span>
                  </h1>
                  {formText ? (
                    <p className="cms-auth__intro-text">{formText}</p>
                  ) : null}
                </div>
              </div>
              {error ? (
                <p className="cms-auth__alert cms-auth__alert--error" role="alert">
                  {error}
                </p>
              ) : null}
              {info ? (
                <p className="cms-auth__alert cms-auth__alert--info" role="status">
                  {info}
                </p>
              ) : null}
              {children}
            </div>
          </div>
        </div>
      </div>
    </AppParticlesProvider>
    </CmsPreloader>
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
  const toast = useToast()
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
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [showCurrent, setShowCurrent] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [otpExpired, setOtpExpired] = useState(false)
  const [user, setUser] = useState(null)
  const [signOutOpen, setSignOutOpen] = useState(false)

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
          ensureCmsGateCookie()
          setAuthed(true)
          return true
        }
      } catch (err) {
        const status = err?.response?.status
        const timedOut =
          err?.code === 'ECONNABORTED' ||
          /timeout/i.test(String(err?.message || ''))
        const refreshToken = getCmsRefreshToken()

        // Keep the local session on network/timeouts; only rotate/clear on real auth failure.
        if (!timedOut && status === 401 && refreshToken) {
          try {
            const refreshRes = await axios.post(
              `${getApiBaseUrl()}/auth/refresh-token`,
              { refreshToken },
              { timeout: 15000 },
            )
            const refreshed = refreshRes?.data || {}
            const newAccess =
              refreshed?.accessToken || refreshed?.token || null
            const newRefresh = refreshed?.refreshToken || refreshToken
            const nextUser = refreshed?.user || null
            if (newAccess) {
              setCmsTokenSession(newAccess, nextUser, newRefresh)
              setUser(nextUser || getCmsUser())
              ensureCmsGateCookie()
              setAuthed(true)
              return true
            }
          } catch {
            // fall through to clear only when refresh fails
          }
          clearCmsAuth()
          setAuthed(false)
          setUser(null)
          return false
        }

        if (!timedOut && status === 401) {
          clearCmsAuth()
          setAuthed(false)
          setUser(null)
          return false
        }

        // Network blip / API waking up: keep cached user signed in.
        const cached = getCmsUser()
        setUser(cached)
        ensureCmsGateCookie()
        setAuthed(Boolean(cached || token))
        return Boolean(cached || token)
      }
    }

    const cached = getCmsUser()
    setUser(cached)
    ensureCmsGateCookie()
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
    function onExpired(event) {
      clearCmsAuth()
      setAuthed(false)
      setUser(null)
      setMode('login')
      setError(
        event?.detail?.message || 'Session expired. Please sign in again.',
      )
      if (pathname && pathname !== '/cms' && pathname.startsWith('/cms')) {
        router.replace('/cms')
      }
    }
    window.addEventListener('cms:auth-expired', onExpired)
    return () => window.removeEventListener('cms:auth-expired', onExpired)
  }, [pathname, router])

  useEffect(() => {
    if (!ready || !authed) return
    const nextPath = searchParams?.get('next')
    if (
      nextPath &&
      nextPath.startsWith('/cms') &&
      !nextPath.startsWith('//') &&
      nextPath !== pathname
    ) {
      router.replace(nextPath)
    }
  }, [ready, authed, searchParams, pathname, router])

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
    const ok = toastIfInvalid(toast, [
      {
        ok: Boolean(currentPassword),
        message: 'Current password is required.',
      },
      {
        ok:
          password.length >= 8 &&
          /[a-zA-Z]/.test(password) &&
          /[0-9]/.test(password),
        message:
          'New password must be at least 8 characters with a letter and a number.',
      },
      {
        ok: password === confirmPassword,
        message: 'New passwords do not match.',
      },
    ])
    if (!ok) {
      setError('Please complete the required fields.')
      return
    }
    const token = getCmsToken()
    if (!token) {
      const msg = 'Sign in with a CMS account to change your password.'
      setError(msg)
      toast.error(msg)
      return
    }
    setBusy(true)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/change-password`,
        { currentPassword, newPassword: password },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      const msg = data?.message || 'Password updated successfully.'
      setInfo(msg)
      toast.success(msg)
      setCurrentPassword('')
      setPassword('')
      setConfirmPassword('')
      setTimeout(
        () => router.replace(getFirstAllowedHref(getCmsPermissions(getCmsUser()))),
        1000,
      )
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Your password could not be updated. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  function enterCms(nextUser) {
    setUser(nextUser || null)
    setAuthed(true)
    const nextPath = searchParams?.get('next')
    const safeNext =
      nextPath &&
      nextPath.startsWith('/cms') &&
      !nextPath.startsWith('//')
        ? nextPath
        : null
    router.replace(
      safeNext || getFirstAllowedHref(getCmsPermissions(nextUser)),
    )
  }

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(email.trim()), message: 'Email is required.' },
      {
        ok: !email.trim() || isValidEmail(email),
        message: 'Please enter a valid email address.',
      },
      { ok: Boolean(password), message: 'Password is required.' },
    ])
    if (!ok) {
      setError('Please complete the required fields.')
      return
    }
    setBusy(true)
    try {
      const { data } = await axios.post(`${getApiBaseUrl()}/auth/login`, {
        email: email.trim(),
        password,
      })
      if (!data?.token) throw new Error('Login did not return a token')
      setCmsTokenSession(
        data.accessToken || data.token,
        data.user,
        data.refreshToken,
        data.session || null,
      )
      setPassword('')
      toast.success(
        data?.message || 'Signed in successfully.',
        'Welcome',
      )
      enterCms(data.user)
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || 'Login failed'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleForgotEmail(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(email.trim()), message: 'Email is required.' },
      {
        ok: !email.trim() || isValidEmail(email),
        message: 'Please enter a valid email address.',
      },
    ])
    if (!ok) return
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/forgot-password`,
        { email: email.trim() },
      )
      const msg =
        data?.message ||
        'If an account exists for that email, a verification code has been sent.'
      setInfo(msg)
      toast.success(msg)
      setForgotStep(1)
      router.replace(
        `/cms/forgot-password?email=${encodeURIComponent(email.trim())}&step=verify`,
      )
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'The verification code could not be sent. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyResetOtp(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(email.trim()), message: 'Email is required.' },
      {
        ok: otp.trim().length === 6,
        message: 'Enter the 6-digit verification code.',
      },
    ])
    if (!ok) return
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/verify-reset-otp`,
        { email: email.trim(), otp: otp.trim() },
      )
      setResetTicket(data.resetTicket || '')
      const msg = data?.message || 'Code verified.'
      setInfo(msg)
      toast.success(msg)
      setForgotStep(2)
    } catch (err) {
      if (err.response?.data?.expired) setOtpExpired(true)
      const msg =
        err.response?.data?.message ||
        err.message ||
        'The verification code could not be verified. Please try again.'
      setError(msg)
      toast.error(msg)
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
        err.response?.data?.message ||
          err.message ||
          'The verification code could not be resent. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    const ok = toastIfInvalid(toast, [
      {
        ok: password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password),
        message: 'Password must be at least 8 characters with a letter and a number.',
      },
      {
        ok: password === confirmPassword,
        message: 'Passwords do not match.',
      },
    ])
    if (!ok) return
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
        setCmsTokenSession(
          data.accessToken || data.token,
          data.user,
          data.refreshToken,
          data.session || null,
        )
        setPassword('')
        setConfirmPassword('')
        toast.success(data?.message || 'Password updated.', 'Welcome')
        enterCms(data.user)
      } else {
        const msg = data?.message || 'Password updated. You can sign in now.'
        setInfo(msg)
        toast.success(msg)
        goLogin()
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Your password could not be reset. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyInviteOtp(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(email.trim()), message: 'Email is required.' },
      {
        ok: !email.trim() || isValidEmail(email),
        message: 'Please enter a valid email address.',
      },
      {
        ok: otp.trim().length === 6,
        message: 'Enter the 6-digit verification code.',
      },
    ])
    if (!ok) return
    setBusy(true)
    setOtpExpired(false)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/verify-invite-otp`,
        { email: email.trim(), otp: otp.trim() },
      )
      setActivateTicket(data.activateTicket || '')
      const msg = data?.message || 'Code verified.'
      setInfo(msg)
      toast.success(msg)
      setActivateStep(1)
    } catch (err) {
      if (err.response?.data?.expired) setOtpExpired(true)
      const msg =
        err.response?.data?.message ||
        err.message ||
        'The verification code could not be verified. Please try again.'
      setError(msg)
      toast.error(msg)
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
        err.response?.data?.message ||
          err.message ||
          'The verification code could not be resent. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleActivateInvite(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    const ok = toastIfInvalid(toast, [
      {
        ok: password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password),
        message: 'Password must be at least 8 characters with a letter and a number.',
      },
      {
        ok: password === confirmPassword,
        message: 'Passwords do not match.',
      },
    ])
    if (!ok) return
    setBusy(true)
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/activate-invite`,
        { activateTicket, password },
      )
      if (!data?.token) throw new Error('Activation did not return a token')
      setCmsTokenSession(
        data.accessToken || data.token,
        data.user,
        data.refreshToken,
        data.session || null,
      )
      setPassword('')
      setConfirmPassword('')
      toast.success(data?.message || 'Account activated.', 'Welcome')
      enterCms(data.user)
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Your account could not be activated. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  function confirmLogout() {
    clearCmsAuth()
    setSignOutOpen(false)
    setAuthed(false)
    setUser(null)
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setMode('login')
    setError('')
    setInfo('')
  }

  if (!ready) {
    return <div className="cms-auth" aria-busy="true" aria-hidden="true" />
  }

  // Authenticated change-password: reuse login shell, hide sign-in form.
  if (authed && mode === 'change') {
    return (
      <AuthShell
        badge="CMS"
        introTitleInk="Update"
        introTitleAccent="Password"
        caption="Signed-in staff can update credentials without leaving the auth screen."
        formText="Enter your current password and choose a new one."
        formIcon="lucide:key-round"
        onBack={goDashboard}
        error={error}
        info={info}
      >
        <form className="cms-auth__form" noValidate onSubmit={handleChangePassword}>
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
          introTitleInk="Reset"
          introTitleAccent="Password"
          caption="Secure access for Bladefin CMS roles and staff."
          formText={
            forgotStep === 0
              ? "Enter your email and we'll send you a verification code."
              : forgotStep === 1
                ? `Enter the 6-digit code sent to ${email || 'your email'}`
                : 'Enter and confirm your new password to finish.'
          }
          error={error}
          info={info}
        >
          <AuthSteps steps={FORGOT_STEPS} activeIndex={forgotStep} />

          {forgotStep === 0 ? (
            <form className="cms-auth__form" noValidate onSubmit={handleForgotEmail}>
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
              <div className="cms-auth__links cms-auth__links--center">
                <button
                  type="button"
                  className="cms-auth__link cms-auth__link--nav"
                  onClick={goLogin}
                >
                  Return to sign in
                </button>
              </div>
            </form>
          ) : null}

          {forgotStep === 1 ? (
            <form className="cms-auth__form" noValidate onSubmit={handleVerifyResetOtp}>
              <OtpInput
                value={otp}
                onChange={setOtp}
                disabled={busy}
              />
              {otpExpired ? (
                <p className="cms-auth__hint cms-auth__hint--center">
                  Code expired.{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendResetOtp}
                    disabled={busy}
                  >
                    Try again
                  </button>
                </p>
              ) : (
                <p className="cms-auth__hint cms-auth__hint--center">
                  Didn&apos;t receive the code?{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendResetOtp}
                    disabled={busy}
                  >
                    Try again
                  </button>
                </p>
              )}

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
              <div className="cms-auth__links cms-auth__links--center">
                <button
                  type="button"
                  className="cms-auth__link cms-auth__link--nav"
                  onClick={() => {
                    setForgotStep((s) => Math.max(0, s - 1))
                    setError('')
                  }}
                >
                  Previous step
                </button>
              </div>
            </form>
          ) : null}

          {forgotStep === 2 ? (
            <form className="cms-auth__form" noValidate onSubmit={handleResetPassword}>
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
              <div className="cms-auth__links cms-auth__links--center">
                <button
                  type="button"
                  className="cms-auth__link cms-auth__link--nav"
                  onClick={() => {
                    setForgotStep((s) => Math.max(0, s - 1))
                    setError('')
                  }}
                >
                  Previous step
                </button>
              </div>
            </form>
          ) : null}
        </AuthShell>
      )
    }

    if (mode === 'activate') {
      return (
        <AuthShell
          badge="CMS"
          introTitleInk="Activate"
          introTitleAccent="Account"
          caption="Staff invites expire after 30 minutes. You can resend a new code anytime."
          formText={
            activateStep === 0
              ? `Enter the 6-digit code sent to ${email || 'your email'}`
              : 'Choose a password (min 8 characters) to finish activation and open the dashboard.'
          }
          onBack={activateStep === 0 ? goLogin : () => setActivateStep(0)}
          error={error}
          info={info}
        >
          <AuthSteps steps={ACTIVATE_STEPS} activeIndex={activateStep} />

          {activateStep === 0 ? (
            <form className="cms-auth__form" noValidate onSubmit={handleVerifyInviteOtp}>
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
              <OtpInput
                value={otp}
                onChange={setOtp}
                disabled={busy}
              />
              {otpExpired ? (
                <p className="cms-auth__hint cms-auth__hint--center">
                  Code expired.{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendInviteOtp}
                    disabled={busy}
                  >
                    Try again
                  </button>
                </p>
              ) : (
                <p className="cms-auth__hint cms-auth__hint--center">
                  Didn&apos;t receive the code?{' '}
                  <button
                    type="button"
                    className="cms-auth__link"
                    onClick={handleResendInviteOtp}
                    disabled={busy}
                  >
                    Try again
                  </button>
                </p>
              )}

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
            <form className="cms-auth__form" noValidate onSubmit={handleActivateInvite}>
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
        introTitleInk="Sign"
        introTitleAccent="In"
        caption="Human-led delivery for Dynamics, Salesforce, Power Platform, and cloud roles."
        formText="Enter your email and password to continue."
        error={error}
        info={info}
      >
        <form className="cms-auth__form" noValidate onSubmit={handleLogin}>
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
          <div className="cms-auth__field-meta">
            <button
              type="button"
              className="cms-auth__link cms-auth__link--forgot"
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
          </div>
          <PasswordField
            id="login-password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            show={showPassword}
            onToggleShow={() => setShowPassword((v) => !v)}
          />

          <div className="cms-auth__actions">
            <button
              type="submit"
              className="cms-auth__submit"
              disabled={busy}
            >
              <span>{busy ? 'Signing in…' : 'Sign in'}</span>
              <span className="cms-auth__submit-icon" aria-hidden="true">
                <span className="cms-auth__submit-arrow">→</span>
              </span>
            </button>
          </div>
        </form>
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
          <button
            type="button"
            className="cms-home__ghost-btn"
            onClick={() => setSignOutOpen(true)}
          >
            Sign out
          </button>
        </div>
        <CmsConfirmDialog
          open={signOutOpen}
          title="Sign out"
          description="You will be signed out of the CMS dashboard. Unsaved changes on this page may be lost."
          confirmLabel="Sign out"
          danger
          onCancel={() => setSignOutOpen(false)}
          onConfirm={confirmLogout}
        />
      </>
    )
  }

  return (
    <>
      <CmsSessionGuard enabled={Boolean(authed && ready)} />
      {children}
    </>
  )
}
