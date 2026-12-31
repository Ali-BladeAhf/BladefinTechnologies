'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname, useRouter } from 'next/navigation'
import AppIcon from '../../components/AppIcon'
import DialogCloseButton from '../../components/DialogCloseButton'
import {
  clearNotifications,
  ensureLeadNotifications,
  ensureMailboxNotifications,
  getNotifications,
  hrefForNotification,
  markAllRead,
  markRead,
  NOTIF_TYPES,
  pruneLegacySyncNotifications,
} from '../lib/cmsNotifications'
import cmsAxios from '../../store/api/cmsAxios'
import { CmsContentAreaLoader } from './CmsLoader'
import { CMS_CONTENT_LOADER_MS } from '../hooks/useCmsContentLoader'
import '../styles/CmsNotifications.css'
import '../styles/CmsHome.css'
import '../../styles/DialogCloseButton.css'

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: NOTIF_TYPES.MAILBOX, label: 'Mailbox' },
  { id: NOTIF_TYPES.LEADS, label: 'Leads' },
]

const TYPE_ICON = {
  [NOTIF_TYPES.MAILBOX]: 'lucide:mail',
  [NOTIF_TYPES.LEADS]: 'lucide:users',
  [NOTIF_TYPES.SYSTEM]: 'lucide:bell',
}

function relativeTime(iso) {
  try {
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    if (days < 7) return `${days}d ago`
    return new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    })
  } catch {
    return ''
  }
}

function firstUrl(text = '') {
  const match = String(text).match(/https?:\/\/[^\s]+/i)
  return match?.[0] || ''
}

function stripUrl(text = '') {
  return String(text).replace(/https?:\/\/[^\s]+/gi, '').trim()
}

/**
 * CmsNotificationDrawer — full-height panel portaled to document.body
 * so mailbox ⋯ menus (z-index inside page content) cannot paint over it.
 */
export default function CmsNotificationDrawer({ onClose }) {
  const router = useRouter()
  const pathname = usePathname()
  const [notifications, setNotifications] = useState(() => getNotifications())
  const [tab, setTab] = useState('all')
  const [tabLoading, setTabLoading] = useState(false)
  const [mounted, setMounted] = useState(false)
  const drawerRef = useRef(null)
  const tabTimerRef = useRef(null)

  const selectNotifTab = useCallback((nextId) => {
    if (nextId === tab || tabLoading) return
    setTab(nextId)
    setTabLoading(true)
    if (tabTimerRef.current) window.clearTimeout(tabTimerRef.current)
    tabTimerRef.current = window.setTimeout(() => {
      setTabLoading(false)
      tabTimerRef.current = null
    }, CMS_CONTENT_LOADER_MS)
  }, [tab, tabLoading])

  useEffect(() => {
    return () => {
      if (tabTimerRef.current) window.clearTimeout(tabTimerRef.current)
    }
  }, [])

  const refresh = useCallback(() => {
    setNotifications(getNotifications())
  }, [])

  useEffect(() => {
    setMounted(true)
    pruneLegacySyncNotifications()
    refresh()
  }, [refresh])

  // Hydrate Mailbox + Leads tabs whenever the drawer opens (any CMS page).
  useEffect(() => {
    let cancelled = false

    async function hydrate() {
      try {
        const [mailRes, leadsRes] = await Promise.all([
          cmsAxios.get('/mailbox/messages', {
            params: { folder: 'inbox', page: 1, limit: 25 },
          }),
          cmsAxios.get('/leads'),
        ])
        if (cancelled) return
        ensureMailboxNotifications(
          (mailRes?.data?.data || []).map((row) => ({
            ...row,
            folder: 'inbox',
          })),
        )
        ensureLeadNotifications(leadsRes?.data?.data || [])
        refresh()
      } catch {
        // Drawer still works with whatever is already stored.
      }
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [refresh])

  useEffect(() => {
    window.addEventListener('cms:notifications-updated', refresh)
    return () => window.removeEventListener('cms:notifications-updated', refresh)
  }, [refresh])

  // Close on Escape (page scroll already locked by cms-app shell)
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Keep only drawer scroll while open.
  useEffect(() => {
    const root = document.documentElement
    const { body } = document
    const prevRootOverflow = root.style.overflow
    const prevBodyOverflow = body.style.overflow
    const prevRootOverscroll = root.style.overscrollBehavior
    const prevBodyOverscroll = body.style.overscrollBehavior

    root.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    root.style.overscrollBehavior = 'none'
    body.style.overscrollBehavior = 'none'

    return () => {
      root.style.overflow = prevRootOverflow
      body.style.overflow = prevBodyOverflow
      root.style.overscrollBehavior = prevRootOverscroll
      body.style.overscrollBehavior = prevBodyOverscroll
    }
  }, [])

  const goToNotification = useCallback(
    (item) => {
      const href = hrefForNotification(item)
      if (!href) return

      markRead(item.id)
      refresh()
      onClose?.()

      const pathOnly = href.split('?')[0]
      const params = new URLSearchParams(href.includes('?') ? href.split('?')[1] : '')
      const messageId = params.get('message')
      const leadId = params.get('lead')

      // Defer so the drawer unmount does not cancel client navigation.
      window.setTimeout(() => {
        if (pathname === pathOnly) {
          if (messageId) {
            window.dispatchEvent(
              new CustomEvent('cms:open-mailbox-message', {
                detail: { id: messageId },
              }),
            )
          } else if (leadId) {
            window.dispatchEvent(
              new CustomEvent('cms:open-lead', {
                detail: { id: leadId },
              }),
            )
          } else if (pathOnly === '/cms/inbox') {
            window.dispatchEvent(new CustomEvent('cms:open-mailbox'))
          } else if (pathOnly === '/cms/leads') {
            window.dispatchEvent(new CustomEvent('cms:open-leads'))
          }
          return
        }

        router.push(href)
      }, 0)
    },
    [onClose, pathname, refresh, router],
  )

  const filtered = notifications.filter((n) => {
    if (tab === 'all') return true
    if (tab === 'unread') return !n.read
    return n.type === tab
  })

  function countUnread(tabId) {
    if (tabId === 'all') return notifications.filter((n) => !n.read).length
    if (tabId === 'unread') return notifications.filter((n) => !n.read).length
    return notifications.filter((n) => n.type === tabId && !n.read).length
  }

  const totalUnread = notifications.filter((n) => !n.read).length
  const subtitle =
    totalUnread === 0
      ? 'You are all caught up'
      : `${totalUnread} unread notification${totalUnread === 1 ? '' : 's'}`

  if (!mounted) return null

  return createPortal(
    <>
      <div
        className="cms-notif-backdrop"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        className="cms-notif-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
      >
        <div className="cms-notif-drawer__head">
          <div className="cms-notif-drawer__head-icon">
            <AppIcon icon="lucide:bell" size={18} />
          </div>
          <div className="cms-notif-drawer__head-text">
            <h2 className="cms-notif-drawer__head-title">Notifications</h2>
            <p className="cms-notif-drawer__head-sub">{subtitle}</p>
          </div>
          <div className="cms-notif-drawer__head-actions">
            {notifications.length > 0 && totalUnread > 0 ? (
              <button
                type="button"
                className="cms-notif-drawer__head-btn"
                title="Mark all read"
                aria-label="Mark all read"
                onClick={() => {
                  markAllRead()
                  refresh()
                }}
              >
                <AppIcon icon="lucide:check-check" size={16} />
              </button>
            ) : null}
            {notifications.length > 0 ? (
              <button
                type="button"
                className="cms-notif-drawer__head-btn is-danger"
                title="Clear all"
                aria-label="Clear all"
                onClick={() => {
                  clearNotifications()
                  refresh()
                }}
              >
                <AppIcon icon="lucide:trash-2" size={16} />
              </button>
            ) : null}
            <DialogCloseButton
              className="cms-notif-drawer__close"
              label="Close notifications"
              onClick={onClose}
            />
          </div>
        </div>

        <div className="cms-notif-drawer__tabs" role="tablist">
          {TABS.map((t) => {
            const count = countUnread(t.id)
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`cms-notif-drawer__tab${tab === t.id ? ' is-active' : ''}`}
                onClick={() => selectNotifTab(t.id)}
              >
                {t.label}
                {count > 0 ? (
                  <span className="cms-notif-drawer__tab-count">{count}</span>
                ) : null}
              </button>
            )
          })}
        </div>

        <div
          className={`cms-notif-drawer__list${tabLoading ? ' is-loading' : ''}`}
          role="tabpanel"
        >
          {tabLoading ? (
            <CmsContentAreaLoader label="Loading notifications" />
          ) : filtered.length === 0 ? (
            <div className="cms-notif-drawer__empty">
              <div className="cms-notif-drawer__empty-icon">
                <AppIcon icon="lucide:bell" size={22} />
              </div>
              <p className="cms-notif-drawer__empty-title">No notifications yet</p>
              <p className="cms-notif-drawer__empty-sub">
                {tab === 'unread'
                  ? 'All notifications have been read.'
                  : tab === NOTIF_TYPES.MAILBOX
                    ? 'New incoming emails will appear here one by one.'
                    : tab === NOTIF_TYPES.LEADS
                      ? 'New lead submissions will appear here one by one.'
                      : 'New emails and leads will appear here one by one.'}
              </p>
            </div>
          ) : (
            filtered.map((n) => {
              const url = firstUrl(n.body)
              const bodyText = stripUrl(n.body) || n.body
              return (
                <button
                  key={n.id}
                  type="button"
                  className={`cms-notif-drawer__item${!n.read ? ' is-unread' : ''}`}
                  onClick={() => goToNotification(n)}
                >
                  <span
                    className={`cms-notif-drawer__item-bullet${
                      !n.read ? ' is-active' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`cms-notif-drawer__item-icon is-${n.type || 'system'}`}
                  >
                    <AppIcon
                      icon={TYPE_ICON[n.type] || 'lucide:bell'}
                      size={15}
                    />
                  </span>
                  <span className="cms-notif-drawer__item-body">
                    <span className="cms-notif-drawer__item-top">
                      <span className="cms-notif-drawer__item-title" title={n.title}>
                        <span className="cms-notif-drawer__item-title-text">
                          {n.title}
                        </span>
                        {url ? (
                          <AppIcon
                            icon="lucide:link-2"
                            size={12}
                            className="cms-notif-drawer__item-link-icon"
                          />
                        ) : null}
                      </span>
                      <span className="cms-notif-drawer__item-time">
                        {relativeTime(n.timestamp)}
                      </span>
                    </span>
                    <span className="cms-notif-drawer__item-text">{bodyText}</span>
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </>,
    document.body,
  )
}
