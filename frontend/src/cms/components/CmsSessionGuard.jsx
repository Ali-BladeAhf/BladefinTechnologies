'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { useToast } from '../../components/toast/ToastProvider'
import { getApiBaseUrl } from '../../lib/apiBase'
import {
  clearCmsAuth,
  getCmsRefreshToken,
  getCmsToken,
  isCmsAuthenticated,
  setCmsTokenSession,
} from '../lib/cmsAuth'
import {
  evaluateSession,
  touchSessionActivity,
} from '../lib/cmsSession'

/**
 * Enforces idle (15m) + absolute (8h) session limits, shows a 2-minute warning,
 * refreshes the 15m access JWT, and redirects to login on expiry.
 */
export default function CmsSessionGuard({ enabled }) {
  const toast = useToast()
  const router = useRouter()
  const [warningShown, setWarningShown] = useState(false)
  const refreshingRef = useRef(false)

  const forceLogin = useCallback(
    (reason) => {
      clearCmsAuth()
      const message =
        reason === 'idle'
          ? 'Signed out after 15 minutes of inactivity.'
          : reason === 'absolute'
            ? 'Signed out after the 8-hour session limit.'
            : 'Session expired. Please sign in again.'
      toast.info(message, 'Session ended')
      window.dispatchEvent(
        new CustomEvent('cms:auth-expired', { detail: { message } }),
      )
      router.replace('/cms')
    },
    [router, toast],
  )

  const refreshAccessToken = useCallback(async () => {
    if (refreshingRef.current) return false
    const refreshToken = getCmsRefreshToken()
    if (!refreshToken) return false
    refreshingRef.current = true
    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/auth/refresh-token`,
        { refreshToken },
        { timeout: 15000 },
      )
      const access = data?.accessToken || data?.token
      if (!access) return false
      setCmsTokenSession(
        access,
        data?.user || null,
        data?.refreshToken || refreshToken,
        null,
      )
      return true
    } catch {
      return false
    } finally {
      refreshingRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!enabled || !isCmsAuthenticated() || !getCmsToken()) return undefined

    function onActivity() {
      touchSessionActivity()
      setWarningShown(false)
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach((name) =>
      window.addEventListener(name, onActivity, { passive: true }),
    )
    touchSessionActivity()

    const timer = window.setInterval(async () => {
      const state = evaluateSession()
      if (!state.ok) {
        forceLogin(state.reason)
        return
      }

      if (state.shouldWarn && !warningShown) {
        setWarningShown(true)
        const minutes = Math.max(
          1,
          Math.ceil((state.msUntilExpiry || 0) / 60000),
        )
        toast.info(
          `Your session will expire in about ${minutes} minute${
            minutes === 1 ? '' : 's'
          }. Move the mouse or press a key to stay signed in.`,
          'Session ending soon',
        )
      }

      // Keep access JWT fresh while the absolute/idle window is still valid.
      const token = getCmsToken()
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1] || ''))
          const expMs = Number(payload?.exp || 0) * 1000
          if (expMs && expMs - Date.now() < 2 * 60 * 1000) {
            const ok = await refreshAccessToken()
            if (!ok) forceLogin('access')
          }
        } catch {
          // ignore malformed token; protect() will fail next request
        }
      }
    }, 15000)

    return () => {
      events.forEach((name) => window.removeEventListener(name, onActivity))
      window.clearInterval(timer)
    }
  }, [enabled, forceLogin, refreshAccessToken, toast, warningShown])

  return null
}
