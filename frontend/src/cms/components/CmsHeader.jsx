'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import AppIcon from '../../components/AppIcon'
import StairsIcon from '../../components/StairsIcon'
import { getBreadcrumbs } from '../config/nav'
import { clearCmsAuth, getCmsToken, getCmsUser } from '../lib/cmsAuth'
import CmsConfirmDialog from './CmsConfirmDialog'
import CmsNotificationDrawer from './CmsNotificationDrawer'
import { getUnreadCount } from '../lib/cmsNotifications'
import '../styles/CmsHome.css'
import '../styles/CmsNotifications.css'

function initials(name = '', email = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase()
  const local = String(email).split('@')[0] || 'CM'
  return local.slice(0, 2).toUpperCase()
}

export default function CmsHeader({ onMenuClick }) {
  const pathname = usePathname()
  const router = useRouter()
  const breadcrumbs = getBreadcrumbs(pathname)
  const [user, setUser] = useState(null)
  const [open, setOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [menuMessage, setMenuMessage] = useState('')
  const [menuError, setMenuError] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const menuRef = useRef(null)
  const menuId = useId()

  const refreshUnread = useCallback(() => {
    setUnreadCount(getUnreadCount())
  }, [])

  useEffect(() => {
    refreshUnread()
    window.addEventListener('cms:notifications-updated', refreshUnread)
    return () => window.removeEventListener('cms:notifications-updated', refreshUnread)
  }, [refreshUnread])

  useEffect(() => {
    setUser(getCmsUser())
    function refresh() {
      setUser(getCmsUser())
    }
    window.addEventListener('cms:auth-expired', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('cms:auth-expired', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [pathname])

  useEffect(() => {
    setOpen(false)
    setMenuMessage('')
    setMenuError('')
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined

    function onPointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function requestSignOut() {
    setOpen(false)
    setSignOutOpen(true)
  }

  function confirmSignOut() {
    clearCmsAuth()
    setSignOutOpen(false)
    window.dispatchEvent(new CustomEvent('cms:auth-expired'))
  }

  function handleChangePassword() {
    setOpen(false)
    setMenuMessage('')
    setMenuError('')
    if (!getCmsToken()) {
      setMenuError(
        'No account email on this session. Use Forgot password on the login screen.',
      )
      return
    }
    router.push('/cms/change-password')
  }

  const displayName = user?.name || user?.email || 'CMS user'
  const displayRole = user?.roleName || user?.role || 'User'
  const avatarText = initials(user?.name, user?.email)
  const hasToken = Boolean(getCmsToken())

  return (
    <header className="cms-shell__header">
      <div className="cms-shell__header-left">
        <button
          type="button"
          className="cms-shell__menu-btn"
          aria-label="Open navigation"
          onClick={onMenuClick}
        >
          <StairsIcon size={16} />
        </button>

        <nav className="cms-shell__breadcrumbs" aria-label="Breadcrumb">
          <ol className="cms-shell__breadcrumb-list">
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1
              return (
                <li key={`${crumb.label}-${index}`} className="cms-shell__breadcrumb-item">
                  {index > 0 ? (
                    <span
                      className="cms-shell__breadcrumb-bullet cms-shell__breadcrumb-bullet--sep"
                      aria-hidden="true"
                    />
                  ) : null}
                  {crumb.href && !isLast ? (
                    <Link href={crumb.href} className="cms-shell__breadcrumb-link">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      className="cms-shell__breadcrumb-current"
                      aria-current={isLast ? 'page' : undefined}
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      </div>

      <div className="cms-shell__header-right">
        <Link
          href="/"
          className="cms-shell__btn cms-shell__btn--primary"
          target="_blank"
          rel="noreferrer"
        >
          <span>View site</span>
          <span className="cms-shell__btn-icon" aria-hidden="true">
            <span className="cms-shell__btn-arrow">→</span>
          </span>
        </Link>

        {/* Notification bell */}
        <button
          type="button"
          className={`cms-shell__notif-btn${notifOpen ? ' is-open' : ''}`}
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
          onClick={() => {
            setNotifOpen((v) => {
              const next = !v
              // Close any open mailbox/table ⋯ menus so they don't peek through
              if (next) {
                window.dispatchEvent(new CustomEvent('cms:close-row-menus'))
              }
              return next
            })
          }}
        >
          <AppIcon icon="lucide:bell" size={17} />
          {unreadCount > 0 ? (
            <span className="cms-shell__notif-badge">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : null}
        </button>

        {notifOpen ? (
          <CmsNotificationDrawer onClose={() => setNotifOpen(false)} />
        ) : null}

        <div className="cms-shell__user-menu" ref={menuRef}>
          <button
            type="button"
            className={`cms-shell__user-trigger${open ? ' is-open' : ''}`}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => {
              setOpen((value) => !value)
              setMenuMessage('')
              setMenuError('')
            }}
          >
            <span className="cms-shell__user-avatar" aria-hidden="true">
              {avatarText}
            </span>
            <span className="cms-shell__user-name">{displayName}</span>
            <AppIcon
              icon={open ? 'lucide:chevron-up' : 'lucide:chevron-down'}
              size={14}
              className="cms-shell__user-chevron"
            />
          </button>

          {open ? (
            <div className="cms-shell__user-dropdown" id={menuId} role="menu">
              <div className="cms-shell__user-dropdown-head">
                <p className="cms-shell__user-dropdown-name">{displayName}</p>
                <p className="cms-shell__user-dropdown-role">{displayRole}</p>
              </div>
              <div className="cms-shell__user-dropdown-actions">
                {hasToken ? (
                  <button
                    type="button"
                    className="cms-shell__user-dropdown-item"
                    role="menuitem"
                    onClick={handleChangePassword}
                  >
                    <AppIcon icon="lucide:key-round" size={15} />
                    <span>Change password</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="cms-shell__user-dropdown-item is-danger"
                  role="menuitem"
                  onClick={requestSignOut}
                >
                  <AppIcon icon="lucide:log-out" size={15} />
                  <span>Sign out</span>
                </button>
              </div>
              {menuMessage ? (
                <p className="cms-shell__user-dropdown-note">{menuMessage}</p>
              ) : null}
              {menuError ? (
                <p className="cms-shell__user-dropdown-note is-error">
                  {menuError}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <CmsConfirmDialog
        open={signOutOpen}
        title="Sign out"
        description="You will be signed out of the CMS dashboard. Unsaved changes on this page may be lost."
        confirmLabel="Sign out"
        danger
        onCancel={() => setSignOutOpen(false)}
        onConfirm={confirmSignOut}
      />
    </header>
  )
}
