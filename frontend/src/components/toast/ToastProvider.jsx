'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import AppIcon from '../AppIcon'
import './Toast.css'

const ToastContext = createContext(null)

let toastId = 0

const TOAST_ICONS = {
  success: 'lucide:circle-check',
  error: 'lucide:circle-alert',
  info: 'lucide:info',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const dismiss = useCallback((id) => {
    setToasts((prev) =>
      prev.map((toast) =>
        toast.id === id ? { ...toast, leaving: true } : toast,
      ),
    )
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id))
      const timer = timersRef.current.get(id)
      if (timer) {
        window.clearTimeout(timer)
        timersRef.current.delete(id)
      }
    }, 220)
  }, [])

  const push = useCallback(
    ({ title, message, type = 'info', duration = 4200 }) => {
      const id = ++toastId
      setToasts((prev) => [
        ...prev.slice(-4),
        {
          id,
          title:
            title ||
            (type === 'error'
              ? 'Unable to complete'
              : type === 'success'
                ? 'Success'
                : 'Notice'),
          message: message || '',
          type,
          leaving: false,
        },
      ])
      if (duration > 0) {
        const timer = window.setTimeout(() => dismiss(id), duration)
        timersRef.current.set(id, timer)
      }
      return id
    },
    [dismiss],
  )

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
      timersRef.current.clear()
    }
  }, [])

  const api = useMemo(
    () => ({
      push,
      success: (message, title = 'Success') =>
        push({ type: 'success', title, message }),
      error: (message, title = 'Unable to complete') =>
        push({ type: 'error', title, message }),
      info: (message, title = 'Notice') =>
        push({ type: 'info', title, message }),
      dismiss,
    }),
    [push, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="bf-toast-host" aria-live="polite" aria-relevant="additions">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`bf-toast bf-toast--${toast.type}${
              toast.leaving ? ' is-leaving' : ''
            }`}
            role="status"
          >
            <span className="bf-toast__mark" aria-hidden="true">
              <AppIcon
                icon={TOAST_ICONS[toast.type] || TOAST_ICONS.info}
                size={16}
                strokeWidth={2.2}
              />
            </span>
            <div className="bf-toast__body">
              <p className="bf-toast__title">{toast.title}</p>
              {toast.message ? (
                <p className="bf-toast__message">{toast.message}</p>
              ) : null}
            </div>
            <button
              type="button"
              className="bf-toast__close"
              aria-label="Dismiss notification"
              onClick={() => dismiss(toast.id)}
            >
              <AppIcon icon="lucide:x" size={14} strokeWidth={2.25} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    return {
      push: () => {},
      success: () => {},
      error: () => {},
      info: () => {},
      dismiss: () => {},
    }
  }
  return ctx
}
