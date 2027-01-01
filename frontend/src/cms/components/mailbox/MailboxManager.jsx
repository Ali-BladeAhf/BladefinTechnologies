'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter, useSearchParams } from 'next/navigation'
import gsap from 'gsap'
import AppIcon from '../../../components/AppIcon'
import DialogCloseButton from '../../../components/DialogCloseButton'
import cmsAxios from '../../../store/api/cmsAxios'
import { useToast } from '../../../components/toast/ToastProvider'
import { isValidEmail, toastIfInvalid } from '../../../lib/formToast'
import { lenisEase } from '../../../lib/motion'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import CmsPagination from '../CmsPagination'
import MailboxAttachmentCards from './MailboxAttachmentCards'
import MailboxMessageBody from './MailboxMessageBody'
import {
  ensureMailboxNotifications,
  markMailboxNotificationRead,
  markMailboxNotificationUnread,
  notifyNewMailboxMessages,
} from '../../lib/cmsNotifications'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'
import '../../styles/CmsMailbox.css'
import '../../../styles/CareersApplyModal.css'
import '../../../styles/DialogCloseButton.css'

const MAILBOX_SHOTS = [
  {
    variant: 'primary',
    src: '/images/contact/hero-01.jpg',
  },
  {
    variant: 'secondary',
    src: '/images/contact/hero-02.jpg',
  },
]

function UploadFolderArt() {
  return (
    <svg
      className="careers-apply__drop-art"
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
      <rect
        x="42"
        y="18"
        width="28"
        height="36"
        rx="3"
        fill="#ffffff"
        stroke="#d7e2e3"
      />
      <path
        d="M48 28h16M48 34h16M48 40h10"
        stroke="#9aabad"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="58"
        y="28"
        width="26"
        height="34"
        rx="3"
        fill="#ffffff"
        stroke="#d7e2e3"
      />
      <rect
        x="63"
        y="34"
        width="10"
        height="8"
        rx="1.5"
        fill="#0a8a8f"
        opacity="0.85"
      />
      <rect x="75" y="34" width="5" height="8" rx="1" fill="#5ec4c8" />
      <path
        d="M63 48h16M63 54h12"
        stroke="#9aabad"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="28" cy="28" r="3.5" fill="#5ec4c8" opacity="0.7" />
      <circle cx="96" cy="30" r="2.5" fill="#0a8a8f" opacity="0.55" />
    </svg>
  )
}

const PAGE_SIZES = [10, 20, 50, 100]

/** Prevent Strict Mode remount from kicking off overlapping IMAP syncs. */
let mailboxBootSyncStarted = false

const FOLDERS = [
  { id: 'inbox', label: 'Inbox', icon: 'lucide:inbox' },
  { id: 'sent', label: 'Sent', icon: 'lucide:send' },
  { id: 'drafts', label: 'Drafts', icon: 'lucide:file-text' },
  { id: 'archive', label: 'Archive', icon: 'lucide:archive' },
  { id: 'spam', label: 'Spam', icon: 'lucide:shield-alert' },
  { id: 'trash', label: 'Trash', icon: 'lucide:trash-2' },
]

/** How often (ms) the mailbox background auto-sync fires. */
const AUTO_SYNC_INTERVAL_MS = 5 * 60 * 1000 // 5 minutes

/** IMAP sync can take longer than the default axios timeout. */
const SYNC_TIMEOUT_MS = 90_000
const BOOT_SYNC_LIMIT = 25
const AUTO_SYNC_LIMIT = 20
const MANUAL_SYNC_LIMIT = 40

function syncErrorMessage(err) {
  const raw = String(err?.message || '').toLowerCase()
  if (raw.includes('timeout') || raw.includes('exceeded')) {
    return 'Mailbox sync took too long. Existing messages are still available. Try Sync again in a moment.'
  }
  return (
    err?.message ||
    'Sync could not finish. Existing messages are still available.'
  )
}

function formatDate(value) {
  if (!value) return '—'
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  } catch {
    return '—'
  }
}

function fromLabel(from) {
  if (!from) return '—'
  return from.name || from.address || '—'
}

function providerLabel(provider) {
  if (provider === 'gmail') return 'Gmail'
  if (provider === 'microsoft') return 'Microsoft 365'
  if (provider === 'smtp') return 'SMTP'
  return provider || 'IMAP'
}

const emptyCompose = {
  to: '',
  cc: '',
  subject: '',
  text: '',
  inReplyTo: '',
  references: [],
  mode: 'compose',
}

const MAX_ATTACH_BYTES = 8 * 1024 * 1024

function recipientsLabel(list) {
  if (!Array.isArray(list) || !list.length) return '—'
  return list
    .map((item) => item.name || item.address)
    .filter(Boolean)
    .join(', ')
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const base64 = result.includes(',') ? result.split(',')[1] : result
      resolve(base64)
    }
    reader.onerror = () =>
      reject(new Error(`The file “${file.name}” could not be read.`))
    reader.readAsDataURL(file)
  })
}

export default function MailboxManager() {
  const toast = useToast()
  const [folder, setFolder] = useState('inbox')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [messages, setMessages] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  const [composeOpen, setComposeOpen] = useState(false)
  const [compose, setCompose] = useState(emptyCompose)
  const [showCc, setShowCc] = useState(false)
  const [attachments, setAttachments] = useState([])
  const [draftHint, setDraftHint] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(null)
  const [messageLoading, setMessageLoading] = useState(false)
  const [pendingAction, setPendingAction] = useState(null)
  const [bootstrapped, setBootstrapped] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [inlineReply, setInlineReply] = useState(null)
  const [replyCollapsed, setReplyCollapsed] = useState(false)
  const [recipientDetailsOpen, setRecipientDetailsOpen] = useState(false)
  const [replyHint, setReplyHint] = useState('')
  const attachInputRef = useRef(null)
  const replyAttachRef = useRef(null)
  const replyPanelRef = useRef(null)
  const replyInputRef = useRef(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const draftTimerRef = useRef(null)
  const replyDraftTimerRef = useRef(null)
  const menuRef = useRef(null)
  const composeBackdropRef = useRef(null)
  const composePanelRef = useRef(null)
  const composeOpenTlRef = useRef(null)
  const composeCloseTlRef = useRef(null)
  const composeClosingRef = useRef(false)
  const closeComposeWithMotionRef = useRef(() => {})
  const openMessageRef = useRef(async () => {})

  useEffect(() => {
    const folderParam = String(searchParams?.get('folder') || '').toLowerCase()
    if (!folderParam) return
    if (!FOLDERS.some((item) => item.id === folderParam)) return
    setFolder(folderParam)
    setPage(1)
  }, [searchParams])

  useEffect(() => {
    function onPointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setMenuId(null)
    }
    function onCloseMenus() {
      setMenuId(null)
    }
    function scrollCmsTop() {
      document
        .querySelector('.cms-shell__content')
        ?.scrollTo({ top: 0, behavior: 'smooth' })
    }
    function onOpenMailbox() {
      setSelected(null)
      setMenuId(null)
      setInlineReply(null)
      setFolder('inbox')
      setPage(1)
      scrollCmsTop()
    }
    async function onOpenMailboxMessage(event) {
      const id = String(event?.detail?.id || '').trim()
      if (!id) return
      setFolder('inbox')
      setPage(1)
      setMenuId(null)
      scrollCmsTop()
      await openMessageRef.current({ id })
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('cms:close-row-menus', onCloseMenus)
    window.addEventListener('cms:open-mailbox', onOpenMailbox)
    window.addEventListener('cms:open-mailbox-message', onOpenMailboxMessage)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('cms:close-row-menus', onCloseMenus)
      window.removeEventListener('cms:open-mailbox', onOpenMailbox)
      window.removeEventListener(
        'cms:open-mailbox-message',
        onOpenMailboxMessage,
      )
    }
  }, [])

  function resetCompose() {
    setCompose(emptyCompose)
    setShowCc(false)
    setAttachments([])
    setDraftHint('')
    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current)
      draftTimerRef.current = null
    }
  }

  function finishCloseCompose() {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    composeClosingRef.current = false
    composeCloseTlRef.current = null
    composeOpenTlRef.current = null
    setComposeOpen(false)
    resetCompose()
  }

  function closeComposeWithMotion() {
    if (composeClosingRef.current || !composeOpen) return

    const backdrop = composeBackdropRef.current
    const panel = composePanelRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!backdrop || !panel || reduceMotion) {
      finishCloseCompose()
      return
    }

    composeClosingRef.current = true
    composeCloseTlRef.current?.kill()
    gsap.set([backdrop, panel], { pointerEvents: 'none' })

    const openTl = composeOpenTlRef.current
    if (openTl) {
      gsap.set(backdrop, { autoAlpha: 1 })
      gsap.set(panel, { autoAlpha: 1, y: 0, scale: 1 })
      openTl.eventCallback('onReverseComplete', finishCloseCompose)
      openTl.eventCallback('onComplete', null)
      openTl.reverse()
      composeCloseTlRef.current = openTl
      return
    }

    composeCloseTlRef.current = gsap
      .timeline({
        defaults: { ease: lenisEase },
        onComplete: finishCloseCompose,
      })
      .to(panel, {
        autoAlpha: 0,
        y: 18,
        scale: 0.985,
        duration: 0.48,
      })
      .to(
        backdrop,
        {
          autoAlpha: 0,
          duration: 0.32,
        },
        '-=0.16',
      )
  }

  closeComposeWithMotionRef.current = closeComposeWithMotion

  // Reply icon / Reply buttons: move focus to the reply point
  const replyFocusKey = inlineReply
    ? `${inlineReply.messageId}:${inlineReply.mode}`
    : ''
  useEffect(() => {
    if (!replyFocusKey || replyCollapsed) return undefined
    const panel = replyPanelRef.current
    if (!panel) return undefined
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    const timer = window.setTimeout(() => {
      replyInputRef.current?.focus({ preventScroll: true })
    }, 220)
    return () => window.clearTimeout(timer)
  }, [replyFocusKey, replyCollapsed])

  // Apply Now–style open animation for compose
  useEffect(() => {
    if (!composeOpen) return undefined

    const backdrop = composeBackdropRef.current
    const panel = composePanelRef.current
    if (!backdrop || !panel) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    composeOpenTlRef.current?.kill()
    composeCloseTlRef.current?.kill()
    gsap.killTweensOf([backdrop, panel])

    gsap.set(backdrop, { autoAlpha: 0 })
    gsap.set(panel, {
      autoAlpha: 0,
      y: reduceMotion ? 0 : 18,
      scale: reduceMotion ? 1 : 0.985,
    })

    composeOpenTlRef.current = gsap
      .timeline({
        defaults: { ease: lenisEase },
        onComplete: () => {
          gsap.set(panel, { clearProps: 'transform' })
        },
      })
      .to(backdrop, {
        autoAlpha: 1,
        duration: reduceMotion ? 0.01 : 0.32,
      })
      .to(
        panel,
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: reduceMotion ? 0.01 : 0.48,
        },
        reduceMotion ? 0 : '-=0.16',
      )

    function onKey(e) {
      if (e.key === 'Escape') closeComposeWithMotionRef.current()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      composeOpenTlRef.current?.kill()
      composeOpenTlRef.current = null
      composeCloseTlRef.current?.kill()
      composeCloseTlRef.current = null
    }
  }, [composeOpen])

  const connected = Boolean(status?.connected || status?.ok)
  const folderCounts = status?.folderCounts || {}

  const loadStatus = useCallback(async () => {
    try {
      const { data } = await cmsAxios.get('/mailbox/status')
      const next = data?.data || null
      setStatus(next)
      return next
    } catch (err) {
      const next = {
        connected: false,
        ok: false,
        message:
          err.message ||
          'Mailbox status could not be loaded. Please try again.',
        meta: {},
        folderCounts: {},
      }
      setStatus(next)
      return next
    }
  }, [])

  const loadMessages = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await cmsAxios.get('/mailbox/messages', {
        params: {
          folder,
          q: search || undefined,
          page,
          limit: pageSize,
        },
      })
      const rows = data?.data || []
      setMessages(rows)
      setTotal(data?.total || 0)
      setTotalPages(data?.totalPages || 1)
      // Keep the notification drawer filled with real inbox emails.
      if (folder === 'inbox' && !search && page === 1) {
        ensureMailboxNotifications(
          rows.map((row) => ({ ...row, folder: 'inbox' })),
        )
      }
    } catch (err) {
      setError(
        err.message || 'Messages could not be loaded. Please try again.',
      )
      setMessages([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [folder, search, page, pageSize])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      // Show cached mailbox data immediately — never block the table on IMAP.
      const mailboxStatus = await loadStatus()
      if (cancelled) return
      setBootstrapped(true)

      if (!mailboxStatus?.connected && !mailboxStatus?.ok) {
        toast.error(
          mailboxStatus?.message ||
            'No mailbox connected. Set IMAP/SMTP credentials on the API host, then Sync.',
          'Mailbox',
        )
        return
      }

      if (mailboxBootSyncStarted) return
      mailboxBootSyncStarted = true
      setSyncing(true)
      toast.info(
        `Syncing ${
          mailboxStatus?.meta?.address || 'hr@bladefintechnologies.com'
        } in the background…`,
        'Mailbox',
      )
      try {
        const { data } = await cmsAxios.post(
          '/mailbox/sync',
          {
            limit: BOOT_SYNC_LIMIT,
            folders: ['inbox', 'sent', 'drafts', 'spam', 'trash'],
          },
          { timeout: SYNC_TIMEOUT_MS },
        )
        if (cancelled) return
        await loadStatus()
        await loadMessages()
        if (data?.success) {
          toast.success(
            data.message || 'Mailbox synced with Gmail.',
            'Mailbox synced',
          )
          // Boot sync can pull a large backlog — skip per-message notifications.
        } else {
          toast.error(
            data?.message ||
              'Sync could not finish. Existing messages are still available.',
            'Sync incomplete',
          )
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(syncErrorMessage(err), 'Sync incomplete')
        }
      } finally {
        if (!cancelled) setSyncing(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // Intentionally mount-once: overlapping IMAP syncs cause provider "Command failed".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Auto-sync every 5 minutes (background, silent) ────────────────────────
  const syncingRef = useRef(false)
  useEffect(() => {
    const timer = setInterval(async () => {
      if (syncingRef.current) return
      syncingRef.current = true
      try {
        const { data } = await cmsAxios.post(
          '/mailbox/sync',
          {
            limit: AUTO_SYNC_LIMIT,
            folders: ['inbox', 'sent', 'drafts', 'spam', 'trash'],
          },
          { timeout: SYNC_TIMEOUT_MS },
        )
        await loadStatus()
        await loadMessages()
        if (data?.success) {
          notifyNewMailboxMessages(data?.data?.newMessages || [])
        }
      } catch {
        // silent — don't disrupt user with auto-sync errors
      } finally {
        syncingRef.current = false
      }
    }, AUTO_SYNC_INTERVAL_MS)
    return () => clearInterval(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadStatus, loadMessages])

  useEffect(() => {
    if (!bootstrapped) return
    loadMessages()
  }, [bootstrapped, loadMessages])

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  const {
    contentLoading,
    selectTab,
    setActiveId,
    tabLoading,
    pageLoading,
  } = useCmsContentLoader({
    hasData: !loading || messages.length > 0 || Boolean(error) || status != null,
    loadStatus: loading ? 'loading' : error ? 'failed' : 'succeeded',
    initialTabId: 'inbox',
  })

  useEffect(() => {
    setActiveId(folder)
  }, [folder, setActiveId])

  function changeFolder(nextFolder) {
    if (!nextFolder || nextFolder === folder) return
    if (pageLoading || tabLoading) return
    selectTab(nextFolder)
    setMenuId(null)
    setFolder(nextFolder)
    setPage(1)
  }

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1
  const rangeEnd = Math.min(total, page * pageSize)

  const emptyCopy = useMemo(() => {
    if (!connected) {
      return (
        status?.message ||
        'No mailbox connected. Set IMAP/SMTP credentials on the API host, then Sync.'
      )
    }
    if (search) return 'No messages match your search.'
    return `No messages in ${folder}.`
  }, [connected, folder, search, status?.message])

  async function handleSync() {
    if (syncing) return
    setSyncing(true)
    toast.info(
      `Syncing ${
        status?.meta?.address || 'hr@bladefintechnologies.com'
      } in the background…`,
      'Mailbox',
    )
    try {
      const { data } = await cmsAxios.post(
        '/mailbox/sync',
        {
          limit: MANUAL_SYNC_LIMIT,
          folders: ['inbox', 'sent', 'drafts', 'spam', 'trash'],
        },
        { timeout: SYNC_TIMEOUT_MS },
      )
      await loadStatus()
      await loadMessages()
      if (data?.success) {
        toast.success(
          data.message || 'Mailbox synced with Gmail.',
          'Mailbox synced',
        )
        notifyNewMailboxMessages(data?.data?.newMessages || [])
      } else {
        toast.error(
          data?.message ||
            'Sync could not finish. Existing messages are still available.',
          'Sync incomplete',
        )
      }
    } catch (err) {
      toast.error(syncErrorMessage(err), 'Sync incomplete')
    } finally {
      setSyncing(false)
    }
  }

  function closeInlineReply() {
    setInlineReply(null)
    setReplyCollapsed(false)
    setReplyHint('')
    setAttachments([])
    if (replyDraftTimerRef.current) {
      window.clearTimeout(replyDraftTimerRef.current)
      replyDraftTimerRef.current = null
    }
  }

  async function openMessage(row) {
    if (!row?.id) return
    // Open shell instantly — body loads without waiting on IMAP /seen
    closeInlineReply()
    setRecipientDetailsOpen(false)
    setSelected(row)
    setMessageLoading(!row.html && !row.text)
    markMailboxNotificationRead(row.id)
    setMessages((prev) =>
      prev.map((item) =>
        item.id === row.id ? { ...item, seen: true } : item,
      ),
    )
    try {
      const { data } = await cmsAxios.get(`/mailbox/messages/${row.id}`, {
        timeout: 15000,
      })
      if (data?.data) setSelected(data.data)
    } catch (err) {
      if (!row.html && !row.text) {
        toast.error(
          err.message || 'The message could not be opened. Please try again.',
        )
      }
    } finally {
      setMessageLoading(false)
    }
  }

  openMessageRef.current = openMessage

  // Deep-link from notification drawer: /cms/inbox?message=<id>
  useEffect(() => {
    const messageId = String(searchParams?.get('message') || '').trim()
    if (!messageId || !bootstrapped) return

    let cancelled = false
    ;(async () => {
      setFolder('inbox')
      setPage(1)
      await openMessageRef.current({ id: messageId })
      if (cancelled) return
      // Clear the query so refresh does not reopen forever.
      router.replace('/cms/inbox', { scroll: false })
    })()

    return () => {
      cancelled = true
    }
  }, [bootstrapped, router, searchParams])

  async function startReply(message, { replyAll = false } = {}) {
    if (!message?.id) return
    setBusy(true)
    try {
      const { data } = await cmsAxios.get(
        `/mailbox/messages/${message.id}/reply-draft`,
        { params: { replyAll: replyAll ? 1 : 0 } },
      )
      const draft = data?.data || {}
      const payload = {
        messageId: message.id,
        to: draft.to || '',
        subject: draft.subject || '',
        text: '',
        quotedText: draft.text || '',
        inReplyTo: draft.inReplyTo || '',
        references: draft.references || [],
        mode: replyAll ? 'reply-all' : 'reply',
      }

      // Detail view uses the inline reply panel from the screenshots
      if (selected) {
        setAttachments([])
        setReplyCollapsed(false)
        setReplyHint('Drafts auto-save while typing')
        setInlineReply(payload)
        setComposeOpen(false)
        return
      }

      resetCompose()
      setCompose({
        to: draft.to || '',
        cc: '',
        subject: draft.subject || '',
        text: draft.text || '',
        inReplyTo: draft.inReplyTo || '',
        references: draft.references || [],
        mode: replyAll ? 'reply-all' : 'reply',
      })
      setComposeOpen(true)
    } catch (err) {
      toast.error(
        err.message || 'The reply could not be prepared. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function switchInlineReplyMode(replyAll) {
    if (!inlineReply?.messageId) return
    const nextMode = replyAll ? 'reply-all' : 'reply'
    if (inlineReply.mode === nextMode) return
    setBusy(true)
    try {
      const { data } = await cmsAxios.get(
        `/mailbox/messages/${inlineReply.messageId}/reply-draft`,
        { params: { replyAll: replyAll ? 1 : 0 } },
      )
      const draft = data?.data || {}
      setInlineReply((prev) => ({
        ...prev,
        to: draft.to || '',
        subject: draft.subject || prev.subject,
        quotedText: draft.text || '',
        inReplyTo: draft.inReplyTo || prev.inReplyTo,
        references: draft.references || prev.references,
        mode: nextMode,
      }))
    } catch (err) {
      toast.error(
        err.message || 'The reply mode could not be changed. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function sendInlineReply(event) {
    event.preventDefault()
    if (!inlineReply) return
    if (
      !toastIfInvalid(toast, [
        {
          ok: Boolean(inlineReply.to?.split(',')[0]?.trim()),
          message: 'Recipient is missing.',
        },
        {
          ok: Boolean(inlineReply.text?.trim()),
          message: 'Write your reply before sending.',
        },
      ])
    ) {
      return
    }

    setBusy(true)
    try {
      const bodyText = `${inlineReply.text.trim()}${inlineReply.quotedText || ''}`
      const encodedAttachments = await Promise.all(
        attachments.map(async (file) => ({
          filename: file.name,
          contentType: file.type || 'application/octet-stream',
          contentBase64: await readFileAsBase64(file),
        })),
      )
      const { data } = await cmsAxios.post('/mailbox/messages', {
        to: inlineReply.to.trim(),
        subject: inlineReply.subject.trim(),
        text: bodyText,
        inReplyTo: inlineReply.inReplyTo || undefined,
        references: inlineReply.references?.length
          ? inlineReply.references
          : undefined,
        replyToMessageId: inlineReply.inReplyTo || undefined,
        attachments: encodedAttachments.length
          ? encodedAttachments
          : undefined,
      })
      closeInlineReply()
      toast.success(
        data?.message || 'Your reply was sent successfully.',
        'Sent',
      )
      setFolder('sent')
      setPage(1)
      setSelected(null)
      await loadStatus()
      await loadMessages()
    } catch (err) {
      toast.error(
        err.message || 'Your reply could not be sent. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  function handleAttachFiles(fileList) {
    const next = Array.from(fileList || [])
    if (!next.length) return
    const accepted = []
    for (const file of next) {
      if (file.size > MAX_ATTACH_BYTES) {
        toast.error(`${file.name} is larger than 8 MB.`)
        continue
      }
      accepted.push(file)
    }
    if (accepted.length) {
      setAttachments((prev) => [...prev, ...accepted])
      setDraftHint('Attachments added')
    }
  }

  function removeAttachment(index) {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  async function toggleSeen(message, seen) {
    if (!message?.id) return
    setBusy(true)
    try {
      const { data } = await cmsAxios.patch(`/mailbox/messages/${message.id}`, {
        seen,
      })
      toast.success(
        seen
          ? 'The message was marked as read.'
          : 'The message was marked as unread.',
        'Success',
      )
      setSelected(data?.data || { ...message, seen })
      if (seen) markMailboxNotificationRead(message.id)
      else markMailboxNotificationUnread(message.id)
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id ? { ...item, seen } : item,
        ),
      )
    } catch (err) {
      toast.error(
        err.message ||
          'The read state could not be updated. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleCompose(event) {
    event.preventDefault()
    const firstTo = compose.to.split(',')[0]?.trim() || ''
    if (
      !toastIfInvalid(toast, [
        {
          ok: isValidEmail(firstTo),
          message: 'Enter a valid recipient email.',
        },
        {
          ok: Boolean(compose.subject.trim()),
          message: 'Subject is required.',
        },
        {
          ok: Boolean(compose.text.trim()),
          message: 'Message body is required.',
        },
      ])
    ) {
      return
    }

    setBusy(true)
    try {
      const encodedAttachments = await Promise.all(
        attachments.map(async (file) => ({
          filename: file.name,
          contentType: file.type || 'application/octet-stream',
          contentBase64: await readFileAsBase64(file),
        })),
      )
      const { data } = await cmsAxios.post('/mailbox/messages', {
        to: compose.to.trim(),
        cc: compose.cc.trim() || undefined,
        subject: compose.subject.trim(),
        text: compose.text.trim(),
        inReplyTo: compose.inReplyTo || undefined,
        references: compose.references?.length
          ? compose.references
          : undefined,
        replyToMessageId: compose.inReplyTo || undefined,
        attachments: encodedAttachments.length
          ? encodedAttachments
          : undefined,
      })
      closeComposeWithMotion()
      toast.success(
        data?.message || 'Your email was sent successfully.',
        'Sent',
      )
      setFolder('sent')
      setPage(1)
      await loadStatus()
      await loadMessages()
    } catch (err) {
      toast.error(
        err.message || 'Your email could not be sent. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!composeOpen) return undefined
    const hasContent =
      Boolean(compose.to.trim()) ||
      Boolean(compose.cc.trim()) ||
      Boolean(compose.subject.trim()) ||
      Boolean(compose.text.trim()) ||
      attachments.length > 0
    if (!hasContent) {
      setDraftHint('')
      return undefined
    }

    if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current)
    setDraftHint('Saving draft…')
    draftTimerRef.current = window.setTimeout(() => {
      setDraftHint('Drafts auto-save while typing')
    }, 900)

    return () => {
      if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current)
    }
  }, [
    composeOpen,
    compose.to,
    compose.cc,
    compose.subject,
    compose.text,
    attachments.length,
  ])

  async function confirmPendingAction() {
    if (!pendingAction?.id) return
    setBusy(true)
    try {
      if (pendingAction.type === 'trash' || pendingAction.type === 'delete') {
        const { data } = await cmsAxios.delete(
          `/mailbox/messages/${pendingAction.id}`,
        )
        toast.success(
          data?.message ||
            (pendingAction.type === 'delete'
              ? 'The message was permanently deleted.'
              : 'The message was moved to Trash.'),
          pendingAction.type === 'delete' ? 'Message deleted' : 'Moved to Trash',
        )
      } else if (pendingAction.type === 'archive') {
        const { data } = await cmsAxios.patch(
          `/mailbox/messages/${pendingAction.id}`,
          { folder: 'archive' },
        )
        toast.success(
          data?.message || 'The message was archived successfully.',
          'Message archived',
        )
      } else if (pendingAction.type === 'restore' || pendingAction.type === 'not-spam') {
        const { data } = await cmsAxios.patch(
          `/mailbox/messages/${pendingAction.id}`,
          { folder: 'inbox' },
        )
        toast.success(
          data?.message ||
            (pendingAction.type === 'not-spam'
              ? 'The message was marked as not spam and moved to Inbox.'
              : 'The message was restored to Inbox.'),
          pendingAction.type === 'not-spam' ? 'Not spam' : 'Restored',
        )
      }
      setPendingAction(null)
      setSelected(null)
      await loadStatus()
      await loadMessages()
    } catch (err) {
      toast.error(
        err.message ||
          'The mailbox action could not be completed. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  const confirmCopy = useMemo(() => {
    if (!pendingAction) return null
    const provider = providerLabel(status?.meta?.provider)
    if (pendingAction.type === 'delete') {
      return (
        <>
          This will permanently delete <strong>{pendingAction.label}</strong>{' '}
          from both {provider} and the CMS. This cannot be undone.
        </>
      )
    }
    if (pendingAction.type === 'trash') {
      return (
        <>
          This will move <strong>{pendingAction.label}</strong> to Trash on{' '}
          {provider}. You can restore it later from Trash.
        </>
      )
    }
    if (pendingAction.type === 'archive') {
      return (
        <>
          This will archive <strong>{pendingAction.label}</strong> on{' '}
          {provider}. You can find it later in Archive.
        </>
      )
    }
    if (pendingAction.type === 'not-spam') {
      return (
        <>
          This will mark <strong>{pendingAction.label}</strong> as not spam and
          move it to Inbox.
        </>
      )
    }
    return (
      <>
        This will restore <strong>{pendingAction.label}</strong> to Inbox on{' '}
        {provider}.
      </>
    )
  }, [pendingAction, status?.meta?.provider])

  const folderLabel =
    FOLDERS.find((item) => item.id === folder)?.label || 'Inbox'
  const hasUrlFilter =
    Boolean(searchParams?.get('folder')) || Boolean(searchParams?.get('message'))

  return (
    <div className="cms-mailbox">
      {selected ? (
        <>
          <div className="cms-mailbox__header">
            <div>
              <h1 className="cms-mailbox__title">Email</h1>
              <p className="cms-mailbox__intro">
                {selected.subject || '(no subject)'}
              </p>
            </div>
          </div>

          <article className="cms-mailbox__gmail">
            <div className="cms-mailbox__gmail-toolbar" role="toolbar">
              <button
                type="button"
                className="cms-mailbox__gmail-tool"
                aria-label={`Back to ${folderLabel}`}
                title={`Back to ${folderLabel}`}
                onClick={() => {
                  closeInlineReply()
                  setRecipientDetailsOpen(false)
                  setSelected(null)
                }}
              >
                <AppIcon icon="lucide:arrow-left" size={18} />
              </button>
              <button
                type="button"
                className="cms-mailbox__gmail-tool"
                aria-label="Archive"
                title="Archive"
                disabled={busy || folder === 'archive'}
                onClick={() =>
                  setPendingAction({
                    type: 'archive',
                    id: selected.id,
                    label: selected.subject || '(no subject)',
                  })
                }
              >
                <AppIcon icon="lucide:archive" size={17} />
              </button>
              <button
                type="button"
                className="cms-mailbox__gmail-tool is-danger"
                aria-label={
                  folder === 'trash' ? 'Delete forever' : 'Move to trash'
                }
                title={
                  folder === 'trash' ? 'Delete forever' : 'Move to trash'
                }
                disabled={busy}
                onClick={() =>
                  setPendingAction({
                    type: folder === 'trash' ? 'delete' : 'trash',
                    id: selected.id,
                    label: selected.subject || '(no subject)',
                  })
                }
              >
                <AppIcon icon="lucide:trash-2" size={17} />
              </button>
              <button
                type="button"
                className="cms-mailbox__gmail-tool"
                aria-label="Mark as unread"
                title="Mark as unread"
                disabled={busy}
                onClick={async () => {
                  try {
                    await cmsAxios.patch(`/mailbox/messages/${selected.id}`, {
                      seen: false,
                    })
                    setSelected((prev) =>
                      prev ? { ...prev, seen: false } : prev,
                    )
                    markMailboxNotificationUnread(selected.id)
                    toast.success(
                      'The message was marked as unread.',
                      'Success',
                    )
                    await loadMessages()
                  } catch (err) {
                    toast.error(
                      err.message ||
                        'The message could not be updated. Please try again.',
                    )
                  }
                }}
              >
                <AppIcon icon="lucide:mail" size={17} />
              </button>
              <span className="cms-mailbox__gmail-tool-spacer" />
              <button
                type="button"
                className="cms-mailbox__gmail-tool"
                aria-label={selected.linkedLeadId ? 'Linked' : 'Link to lead'}
                title={
                  selected.linkedLeadId
                    ? 'Linked to lead'
                    : 'Link to lead'
                }
                disabled={busy}
                onClick={() =>
                  toast.info(
                    selected.linkedLeadId
                      ? 'This email is already linked to a lead.'
                      : 'Open Leads to connect this email to a contact submission.',
                    'Lead link',
                  )
                }
              >
                <AppIcon icon="lucide:link" size={16} />
              </button>
            </div>

            <h2 className="cms-mailbox__gmail-subject">
              {selected.subject || '(no subject)'}
            </h2>

            <div className="cms-mailbox__gmail-sender">
              <div
                className="cms-mailbox__gmail-avatar"
                aria-hidden="true"
                title={fromLabel(selected.from)}
              >
                <AppIcon icon="lucide:user" size={22} strokeWidth={1.75} />
              </div>
              <div className="cms-mailbox__gmail-sender-main">
                <div className="cms-mailbox__gmail-sender-row">
                  <span className="cms-mailbox__gmail-sender-name">
                    {fromLabel(selected.from)}
                  </span>
                  {selected.from?.address ? (
                    <span className="cms-mailbox__gmail-sender-email">
                      &lt;{selected.from.address}&gt;
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="cms-mailbox__gmail-to-me"
                  aria-expanded={recipientDetailsOpen}
                  onClick={() => setRecipientDetailsOpen((open) => !open)}
                >
                  <span>to me</span>
                  <AppIcon
                    icon={
                      recipientDetailsOpen
                        ? 'lucide:chevron-up'
                        : 'lucide:chevron-down'
                    }
                    size={14}
                  />
                </button>
                {recipientDetailsOpen ? (
                  <div className="cms-mailbox__gmail-details">
                    <div>
                      <span>from:</span>{' '}
                      {fromLabel(selected.from)}
                      {selected.from?.address
                        ? ` <${selected.from.address}>`
                        : ''}
                    </div>
                    <div>
                      <span>to:</span> {recipientsLabel(selected.to)}
                    </div>
                    {selected.cc?.length ? (
                      <div>
                        <span>cc:</span> {recipientsLabel(selected.cc)}
                      </div>
                    ) : null}
                    <div>
                      <span>date:</span> {formatDate(selected.date)}
                    </div>
                    <div>
                      <span>subject:</span>{' '}
                      {selected.subject || '(no subject)'}
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="cms-mailbox__gmail-sender-aside">
                <time className="cms-mailbox__gmail-date">
                  {formatDate(selected.date)}
                </time>
                <button
                  type="button"
                  className="cms-mailbox__gmail-tool"
                  aria-label="Reply"
                  title="Reply"
                  disabled={busy}
                  onClick={() => startReply(selected)}
                >
                  <AppIcon icon="lucide:reply" size={17} />
                </button>
              </div>
            </div>

            <div className="cms-mailbox__gmail-content">
              <MailboxMessageBody
                message={selected}
                loading={messageLoading}
              />
              {!messageLoading ? (
                <MailboxAttachmentCards attachments={selected.attachments} />
              ) : null}
            </div>

            {inlineReply ? (
              <form
                ref={replyPanelRef}
                className={`cms-mailbox__reply-panel${
                  replyCollapsed ? ' is-collapsed' : ''
                }`}
                onSubmit={sendInlineReply}
                noValidate
              >
                <div className="cms-mailbox__reply-head">
                  <h3 className="cms-mailbox__reply-title">
                    {inlineReply.mode === 'reply-all' ? 'Reply all' : 'Reply'}
                  </h3>
                  <div className="cms-mailbox__reply-head-actions">
                    <button
                      type="button"
                      className="cms-mailbox__reply-switch"
                      disabled={busy}
                      onClick={() =>
                        switchInlineReplyMode(
                          inlineReply.mode !== 'reply-all',
                        )
                      }
                    >
                      <AppIcon
                        icon={
                          inlineReply.mode === 'reply-all'
                            ? 'lucide:reply'
                            : 'lucide:reply-all'
                        }
                        size={14}
                      />
                      {inlineReply.mode === 'reply-all'
                        ? 'Reply only'
                        : 'Reply all'}
                    </button>
                    <button
                      type="button"
                      className="cms-mailbox__reply-collapse"
                      aria-label={
                        replyCollapsed ? 'Expand reply' : 'Collapse reply'
                      }
                      onClick={() => setReplyCollapsed((v) => !v)}
                    >
                      <AppIcon
                        icon={
                          replyCollapsed
                            ? 'lucide:chevron-down'
                            : 'lucide:chevron-up'
                        }
                        size={16}
                      />
                    </button>
                  </div>
                </div>

                {!replyCollapsed ? (
                  <>
                    <label className="cms-mailbox__reply-field">
                      <textarea
                        ref={replyInputRef}
                        className="cms-mailbox__reply-input"
                        rows={5}
                        placeholder="Write your reply..."
                        value={inlineReply.text}
                        onChange={(e) => {
                          const value = e.target.value
                          setInlineReply((prev) =>
                            prev ? { ...prev, text: value } : prev,
                          )
                          setReplyHint('Saving draft…')
                          if (replyDraftTimerRef.current) {
                            window.clearTimeout(replyDraftTimerRef.current)
                          }
                          replyDraftTimerRef.current = window.setTimeout(() => {
                            setReplyHint('Drafts auto-save while typing')
                          }, 900)
                        }}
                      />
                    </label>

                    {attachments.length ? (
                      <ul className="cms-mailbox__reply-files">
                        {attachments.map((file, index) => (
                          <li key={`${file.name}-${index}`}>
                            <span>{file.name}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${file.name}`}
                              onClick={() => removeAttachment(index)}
                            >
                              <AppIcon icon="lucide:x" size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <div className="cms-mailbox__reply-footer">
                      <p className="cms-mailbox__reply-hint">
                        {replyHint || 'Drafts auto-save while typing'}
                      </p>
                      <div className="cms-mailbox__reply-actions">
                        <button
                          type="button"
                          className="cms-mailbox__detail-reply"
                          disabled={busy}
                          onClick={() => replyAttachRef.current?.click()}
                        >
                          <AppIcon icon="lucide:paperclip" size={14} />
                          Attach file
                        </button>
                        <input
                          ref={replyAttachRef}
                          type="file"
                          multiple
                          className="cms-mailbox__reply-file-input"
                          onChange={(e) => {
                            handleAttachFiles(e.target.files)
                            e.target.value = ''
                          }}
                        />
                        <button
                          type="button"
                          className="cms-mailbox__detail-reply"
                          disabled={busy}
                          onClick={closeInlineReply}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="cms-shell__btn cms-shell__btn--primary"
                          disabled={busy || !connected}
                        >
                          <span>{busy ? 'Sending…' : 'Send reply'}</span>
                          <span
                            className="cms-shell__btn-icon"
                            aria-hidden="true"
                          >
                            <span className="cms-shell__btn-arrow">→</span>
                          </span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}
              </form>
            ) : (
              <div className="cms-mailbox__detail-footer">
                <button
                  type="button"
                  className="cms-mailbox__detail-reply"
                  disabled={busy}
                  onClick={() => startReply(selected)}
                >
                  <AppIcon icon="lucide:reply" size={15} />
                  Reply
                </button>
                <button
                  type="button"
                  className="cms-mailbox__detail-reply"
                  disabled={busy}
                  onClick={() => startReply(selected, { replyAll: true })}
                >
                  <AppIcon icon="lucide:reply-all" size={15} />
                  Reply all
                </button>
              </div>
            )}
          </article>
        </>
      ) : (
        <>
      <div className="cms-mailbox__header">
        <div>
          <h1 className="cms-mailbox__title">Inbox</h1>
          <p className="cms-mailbox__intro">
            Manage company email for{' '}
            {status?.meta?.address || 'hr@bladefintechnologies.com'}. Changes
            sync with the connected{' '}
            {providerLabel(status?.meta?.provider || 'gmail')} account.
          </p>
        </div>
        <div className="cms-mailbox__header-actions">
          {hasUrlFilter ? (
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={() => {
                setSelected(null)
                setMenuId(null)
                setInlineReply(null)
                setQuery('')
                setSearch('')
                setFolder('inbox')
                setPage(1)
                router.replace('/cms/inbox', { scroll: false })
              }}
            >
              <span>Back to all data</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <AppIcon icon="lucide:filter-x" size={13} />
              </span>
            </button>
          ) : null}
          <button
            type="button"
            className="cms-shell__btn cms-shell__btn--primary"
            onClick={handleSync}
            disabled={syncing}
          >
            <span>{syncing ? 'Syncing…' : 'Sync'}</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:refresh-cw" size={13} />
            </span>
          </button>
          <button
            type="button"
            className="cms-shell__btn cms-shell__btn--primary"
            onClick={() => {
              resetCompose()
              setComposeOpen(true)
            }}
          >
            <span>Compose</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:pen-line" size={13} />
            </span>
          </button>
        </div>
      </div>

      <div className="cms-mailbox__toolbar">
        <div className="cms-mailbox__folders" role="tablist" aria-label="Folders">
          {FOLDERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={folder === item.id}
              className={`cms-mailbox__folder${
                folder === item.id ? ' is-active' : ''
              }`}
              onClick={() => changeFolder(item.id)}
              disabled={pageLoading || (tabLoading && folder !== item.id)}
            >
              <AppIcon icon={item.icon} size={15} />
              <span>{item.label}</span>
              {folderCounts[item.id] ? (
                <span className="cms-mailbox__folder-count">
                  {folderCounts[item.id]}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <label
          className={`cms-home__field cms-mailbox__search${
            query ? ' is-filled' : ''
          }`}
        >
          <input
            className="cms-home__input"
            value={query}
            placeholder=" "
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="cms-home__label">Search subject, sender…</span>
        </label>
      </div>

      {error ? <p className="cms-home__status is-error">{error}</p> : null}

      {contentLoading ? (
        <CmsContentAreaLoader label="Loading mailbox" />
      ) : (
        <div
          className={`cms-mailbox__table-wrap${
            menuId ? ' is-menu-open' : ''
          }`}
        >
          <table className="cms-mailbox__table">
            <thead>
              <tr>
                <th className="cms-mailbox__col-date">Date</th>
                <th>From</th>
                <th>Mailbox</th>
                <th>Mailbox owner</th>
                <th>Provider</th>
                <th className="cms-mailbox__col-subject">Subject</th>
                <th>Direction</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!messages.length ? (
                <tr>
                  <td colSpan={8}>
                    <CmsEmptyState
                      icon={
                        !connected
                          ? 'lucide:unplug'
                          : search
                            ? 'lucide:search'
                            : 'lucide:inbox'
                      }
                      title={
                        !connected
                          ? 'Mailbox not connected'
                          : search
                            ? 'No matching messages'
                            : 'No messages'
                      }
                      description={emptyCopy}
                    />
                  </td>
                </tr>
              ) : (
                messages.map((row) => (
                  <tr
                    key={row.id}
                    className={`cms-mailbox__row${row.seen ? '' : ' is-unread'}`}
                    tabIndex={0}
                    onClick={() => openMessage(row)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        openMessage(row)
                      }
                    }}
                  >
                    <td className="cms-mailbox__col-date">{formatDate(row.date)}</td>
                    <td>
                      <div>{fromLabel(row.from)}</div>
                      <div style={{ color: '#6b7c7e', fontSize: '0.75rem' }}>
                        {row.from?.address || ''}
                      </div>
                    </td>
                    <td>{row.mailbox || '—'}</td>
                    <td>{row.mailboxOwner || 'HR'}</td>
                    <td>
                      <span
                        className={`cms-mailbox__badge cms-mailbox__badge--${
                          String(row.provider || 'gmail').toLowerCase()
                        }`}
                      >
                        <span className="cms-mailbox__badge-dot" aria-hidden="true" />
                        {providerLabel(row.provider)}
                      </span>
                    </td>
                    <td
                      className="cms-mailbox__col-subject"
                      title={row.subject || '(no subject)'}
                    >
                      <span className="cms-mailbox__subject-text">
                        {row.subject || '(no subject)'}
                      </span>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {row.direction || '—'}
                    </td>
                    <td
                      className="cms-rbac__col-actions"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <div
                        className="cms-rbac__menu"
                        ref={menuId === row.id ? menuRef : null}
                      >
                        <button
                          type="button"
                          className="cms-rbac__menu-btn"
                          aria-label={`Actions for ${row.subject || 'message'}`}
                          aria-expanded={menuId === row.id}
                          onClick={() =>
                            setMenuId((current) =>
                              current === row.id ? null : row.id,
                            )
                          }
                        >
                          <AppIcon icon="lucide:ellipsis" size={16} />
                        </button>
                        {menuId === row.id ? (
                          <div
                            className="cms-rbac__menu-panel cms-mailbox__menu-panel"
                            role="menu"
                          >
                            <button
                              type="button"
                              className="cms-rbac__menu-item"
                              role="menuitem"
                              onClick={() => {
                                setMenuId(null)
                                openMessage(row)
                              }}
                            >
                              <AppIcon icon="lucide:eye" size={15} />
                              View email
                            </button>
                            <button
                              type="button"
                              className="cms-rbac__menu-item"
                              role="menuitem"
                              onClick={() => {
                                setMenuId(null)
                                toggleSeen(row, !row.seen)
                              }}
                            >
                              <AppIcon
                                icon={
                                  row.seen ? 'lucide:mail' : 'lucide:mail-open'
                                }
                                size={15}
                              />
                              {row.seen ? 'Mark unread' : 'Mark read'}
                            </button>
                            {folder !== 'archive' && folder !== 'trash' && folder !== 'spam' ? (
                              <button
                                type="button"
                                className="cms-rbac__menu-item"
                                role="menuitem"
                                onClick={() => {
                                  setMenuId(null)
                                  setPendingAction({
                                    type: 'archive',
                                    id: row.id,
                                    label: row.subject || '(no subject)',
                                  })
                                }}
                              >
                                <AppIcon icon="lucide:archive" size={15} />
                                Archive
                              </button>
                            ) : null}
                            {folder === 'archive' || folder === 'trash' ? (
                              <button
                                type="button"
                                className="cms-rbac__menu-item"
                                role="menuitem"
                                onClick={() => {
                                  setMenuId(null)
                                  setPendingAction({
                                    type: 'restore',
                                    id: row.id,
                                    label: row.subject || '(no subject)',
                                  })
                                }}
                              >
                                <AppIcon icon="lucide:undo-2" size={15} />
                                Restore
                              </button>
                            ) : null}
                            {folder === 'spam' ? (
                              <button
                                type="button"
                                className="cms-rbac__menu-item"
                                role="menuitem"
                                onClick={() => {
                                  setMenuId(null)
                                  setPendingAction({
                                    type: 'not-spam',
                                    id: row.id,
                                    label: row.subject || '(no subject)',
                                  })
                                }}
                              >
                                <AppIcon icon="lucide:shield-check" size={15} />
                                Not spam
                              </button>
                            ) : null}
                            <div
                              className="cms-mailbox__menu-divider"
                              role="separator"
                            />
                            <button
                              type="button"
                              className="cms-rbac__menu-item is-danger"
                              role="menuitem"
                              onClick={() => {
                                setMenuId(null)
                                setPendingAction({
                                  type:
                                    folder === 'trash' ? 'delete' : 'trash',
                                  id: row.id,
                                  label: row.subject || '(no subject)',
                                })
                              }}
                            >
                              <AppIcon icon="lucide:trash-2" size={15} />
                              {folder === 'trash'
                                ? 'Delete forever'
                                : 'Move to trash'}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <CmsPagination
        page={page}
        totalPages={totalPages}
        total={total}
        limit={pageSize}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        pageSizeOptions={PAGE_SIZES}
        itemLabel="messages"
        disabled={contentLoading}
        onPageChange={(next) => {
          setMenuId(null)
          setPage(next)
        }}
        onLimitChange={(next) => {
          setMenuId(null)
          setPageSize(next)
          setPage(1)
        }}
      />


        </>
      )}

      {composeOpen
        ? createPortal(
            <div
              ref={composeBackdropRef}
              className="careers-apply cms-mailbox-compose"
              role="presentation"
              onClick={closeComposeWithMotion}
            >
              <div
                ref={composePanelRef}
                className="careers-apply__panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="cms-mailbox-compose-title"
                onClick={(event) => event.stopPropagation()}
              >
                <DialogCloseButton
                  className="careers-apply__close"
                  onClick={closeComposeWithMotion}
                  label="Close compose"
                />
                <div className="careers-apply__body">
                  <div className="careers-apply__shell">
                    <aside className="careers-apply__intro">
                      <div className="careers-apply__badge-wrap">
                        <span className="careers-apply__badge">Mailbox</span>
                      </div>
                      <h3 className="careers-apply__intro-title">
                        {compose.mode === 'reply-all'
                          ? 'Reply to everyone'
                          : compose.mode === 'reply'
                            ? 'Reply to message'
                            : 'Compose email'}
                      </h3>
                  <p className="careers-apply__intro-text">
                    Send from{' '}
                    {status?.meta?.address || 'hr@bladefintechnologies.com'}{' '}
                    through the connected{' '}
                    {providerLabel(status?.meta?.provider)} account. Replies and
                    attachments stay in sync with the live mailbox.
                  </p>
                  <div className="careers-apply__stage" aria-hidden="true">
                    <span className="careers-apply__stage-glow" />
                    {MAILBOX_SHOTS.map((shot) => (
                      <figure
                        key={shot.variant}
                        className={`careers-apply__shot careers-apply__shot--${shot.variant}`}
                      >
                        <span className="careers-apply__shot-border" />
                        <div className="careers-apply__shot-frame">
                          <img
                            className="careers-apply__shot-image"
                            src={shot.src}
                            alt=""
                            loading="lazy"
                          />
                        </div>
                      </figure>
                    ))}
                  </div>
                  <p className="careers-apply__photos-caption">
                    Company inbox for HR communications, candidate follow-ups,
                    and client correspondence.
                  </p>
                </aside>

                <div className="careers-apply__form-col">
                  <div className="careers-apply__form-head">
                    <h4
                      id="cms-mailbox-compose-title"
                      className="careers-apply__form-title"
                    >
                      {compose.mode === 'reply-all'
                        ? 'Reply all'
                        : compose.mode === 'reply'
                          ? 'Reply'
                          : 'New message'}
                    </h4>
                    <p className="careers-apply__form-text">
                      Fill in the details below. Fields marked * are required.
                    </p>
                  </div>

                  <form
                    className="careers-apply__form"
                    noValidate
                    onSubmit={handleCompose}
                  >
                    {!connected ? (
                      <p className="careers-apply__status is-error" role="status">
                        No active company mailbox connected. Check IMAP settings,
                        then use Sync.
                      </p>
                    ) : null}

                    <div className="careers-apply__grid">
                      <div
                        className={`careers-apply__field${
                          compose.to ? ' is-filled' : ''
                        }`}
                      >
                        <input
                          id="mailbox-compose-to"
                          className="careers-apply__input"
                          type="text"
                          autoComplete="off"
                          placeholder="recipient@example.com"
                          value={compose.to}
                          onChange={(e) =>
                            setCompose((prev) => ({
                              ...prev,
                              to: e.target.value,
                            }))
                          }
                          required
                        />
                        <label
                          className="careers-apply__label"
                          htmlFor="mailbox-compose-to"
                        >
                          To *
                        </label>
                      </div>

                      {showCc ? (
                        <div
                          className={`careers-apply__field cms-mailbox-compose__cc-field${
                            compose.cc ? ' is-filled' : ''
                          }`}
                        >
                          <input
                            id="mailbox-compose-cc"
                            className="careers-apply__input"
                            type="text"
                            autoComplete="off"
                            placeholder="cc@example.com"
                            value={compose.cc}
                            onChange={(e) =>
                              setCompose((prev) => ({
                                ...prev,
                                cc: e.target.value,
                              }))
                            }
                          />
                          <label
                            className="careers-apply__label"
                            htmlFor="mailbox-compose-cc"
                          >
                            Cc
                          </label>
                          <button
                            type="button"
                            className="cms-mailbox-compose__cc-clear"
                            aria-label="Remove Cc"
                            onClick={() => {
                              setShowCc(false)
                              setCompose((prev) => ({ ...prev, cc: '' }))
                            }}
                          >
                            <AppIcon icon="lucide:x" size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="cms-mailbox-compose__cc-add-wrap">
                          <button
                            type="button"
                            className="cms-mailbox-compose__cc-add"
                            onClick={() => setShowCc(true)}
                          >
                            Add Cc
                          </button>
                        </div>
                      )}

                      <div
                        className={`careers-apply__field careers-apply__field--full${
                          compose.subject ? ' is-filled' : ''
                        }`}
                      >
                        <input
                          id="mailbox-compose-subject"
                          className="careers-apply__input"
                          type="text"
                          autoComplete="off"
                          placeholder="Subject"
                          value={compose.subject}
                          onChange={(e) =>
                            setCompose((prev) => ({
                              ...prev,
                              subject: e.target.value,
                            }))
                          }
                          required
                        />
                        <label
                          className="careers-apply__label"
                          htmlFor="mailbox-compose-subject"
                        >
                          Subject *
                        </label>
                      </div>

                      <div className="careers-apply__field careers-apply__field--full careers-apply__field--file">
                        <span
                          className="careers-apply__file-label"
                          id="mailbox-attach-label"
                        >
                          Attachments
                        </span>
                        <div
                          role="button"
                          tabIndex={0}
                          className={`careers-apply__dropzone${
                            attachments.length ? ' is-filled' : ''
                          }`}
                          aria-labelledby="mailbox-attach-label mailbox-attach-title"
                          onClick={() => attachInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              attachInputRef.current?.click()
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault()
                            e.currentTarget.classList.add('is-dragging')
                          }}
                          onDragLeave={(e) => {
                            e.currentTarget.classList.remove('is-dragging')
                          }}
                          onDrop={(e) => {
                            e.preventDefault()
                            e.currentTarget.classList.remove('is-dragging')
                            handleAttachFiles(e.dataTransfer.files)
                          }}
                        >
                          {attachments.length ? (
                            <>
                              <button
                                type="button"
                                className="careers-apply__drop-change"
                                aria-label="Clear attachments"
                                title="Clear attachments"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setAttachments([])
                                }}
                              >
                                <AppIcon
                                  icon="lucide:refresh-cw"
                                  size={15}
                                  strokeWidth={2.2}
                                />
                              </button>
                              <UploadFolderArt />
                              <div className="careers-apply__drop-copy">
                                <p
                                  id="mailbox-attach-title"
                                  className="careers-apply__drop-title"
                                >
                                  Drop or select file to Upload
                                </p>
                                <p className="careers-apply__drop-text">
                                  Drop files here or click to{' '}
                                  <span className="careers-apply__drop-browse">
                                    browse
                                  </span>{' '}
                                  through your machine.
                                </p>
                                <p className="careers-apply__drop-types">
                                  PDF, DOC, images, and other files (max 8MB each)
                                </p>
                                {attachments.map((file, index) => (
                                  <p
                                    key={`${file.name}-${index}`}
                                    className="careers-apply__drop-selected"
                                    title={file.name}
                                  >
                                    {file.name}
                                  </p>
                                ))}
                              </div>
                            </>
                          ) : (
                            <>
                              <UploadFolderArt />
                              <div className="careers-apply__drop-copy">
                                <p
                                  id="mailbox-attach-title"
                                  className="careers-apply__drop-title"
                                >
                                  Drop or select file to Upload
                                </p>
                                <p className="careers-apply__drop-text">
                                  Drop files here or click to{' '}
                                  <span className="careers-apply__drop-browse">
                                    browse
                                  </span>{' '}
                                  through your machine.
                                </p>
                                <p className="careers-apply__drop-types">
                                  PDF, DOC, images, and other files (max 8MB each)
                                </p>
                              </div>
                            </>
                          )}
                        </div>
                        <input
                          ref={attachInputRef}
                          className="careers-apply__file-input"
                          type="file"
                          multiple
                          onChange={(e) => {
                            handleAttachFiles(e.target.files)
                            e.target.value = ''
                          }}
                        />
                      </div>

                      <div
                        className={`careers-apply__field careers-apply__field--full careers-apply__field--textarea${
                          compose.text ? ' is-filled' : ''
                        }`}
                      >
                        <textarea
                          id="mailbox-compose-message"
                          className="careers-apply__input careers-apply__textarea"
                          rows={4}
                          placeholder="Write your message..."
                          value={compose.text}
                          onChange={(e) =>
                            setCompose((prev) => ({
                              ...prev,
                              text: e.target.value,
                            }))
                          }
                          required
                        />
                        <label
                          className="careers-apply__label"
                          htmlFor="mailbox-compose-message"
                        >
                          Message *
                        </label>
                      </div>
                    </div>

                    <p className="careers-apply__status" role="status">
                      {draftHint || 'Drafts auto-save while typing'}
                    </p>

                    <div className="careers-apply__actions">
                      <button
                        className="careers-apply__submit"
                        type="submit"
                        disabled={busy || !connected}
                      >
                        <span>{busy ? 'Sending…' : 'Send message'}</span>
                        <span
                          className="careers-apply__submit-icon"
                          aria-hidden="true"
                        >
                          <span className="careers-apply__submit-arrow">→</span>
                        </span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>,
            document.body,
          )
        : null}


      <CmsConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === 'delete'
            ? 'Delete message'
            : pendingAction?.type === 'trash'
              ? 'Move to Trash'
              : pendingAction?.type === 'archive'
                ? 'Archive message'
                : pendingAction?.type === 'not-spam'
                  ? 'Not spam'
                  : 'Restore message'
        }
        description={confirmCopy}
        confirmLabel={
          pendingAction?.type === 'delete'
            ? 'Delete'
            : pendingAction?.type === 'trash'
              ? 'Move to Trash'
              : pendingAction?.type === 'archive'
                ? 'Archive'
                : pendingAction?.type === 'not-spam'
                  ? 'Not Spam'
                  : 'Restore'
        }
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmPendingAction}
      />

    </div>
  )
}
