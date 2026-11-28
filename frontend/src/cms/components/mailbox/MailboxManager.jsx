'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import cmsAxios from '../../../store/api/cmsAxios'
import { useToast } from '../../../components/toast/ToastProvider'
import { isValidEmail, toastIfInvalid } from '../../../lib/formToast'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsPagination from '../CmsPagination'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'
import '../../styles/CmsMailbox.css'

const PAGE_SIZES = [10, 20, 50, 100]

const FOLDERS = [
  { id: 'inbox', label: 'Inbox', icon: 'lucide:inbox' },
  { id: 'sent', label: 'Sent', icon: 'lucide:send' },
  { id: 'drafts', label: 'Drafts', icon: 'lucide:file-text' },
  { id: 'archive', label: 'Archive', icon: 'lucide:archive' },
  { id: 'trash', label: 'Trash', icon: 'lucide:trash-2' },
]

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

const emptyCompose = { to: '', subject: '', text: '' }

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
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(null)
  const [pendingAction, setPendingAction] = useState(null)
  const [bootstrapped, setBootstrapped] = useState(false)

  const connected = Boolean(status?.connected || status?.ok)
  const folderCounts = status?.folderCounts || {}

  const loadStatus = useCallback(async () => {
    try {
      const { data } = await cmsAxios.get('/mailbox/status')
      setStatus(data?.data || null)
    } catch (err) {
      setStatus({
        connected: false,
        ok: false,
        message: err.message || 'Could not load mailbox status.',
        meta: {},
        folderCounts: {},
      })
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
      setMessages(data?.data || [])
      setTotal(data?.total || 0)
      setTotalPages(data?.totalPages || 1)
    } catch (err) {
      setError(err.message || 'Failed to load messages')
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
      await loadStatus()
      if (cancelled) return
      setSyncing(true)
      try {
        await cmsAxios.post('/mailbox/sync', { limit: 40 })
        if (!cancelled) await loadStatus()
      } catch {
        // Status banner already explains disconnected / sync failures
      } finally {
        if (!cancelled) {
          setSyncing(false)
          setBootstrapped(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [loadStatus])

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

  const { contentLoading } = useCmsContentLoader({
    hasData: !loading || messages.length > 0 || Boolean(error) || status != null,
    loadStatus: loading ? 'loading' : error ? 'failed' : 'succeeded',
  })

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1
  const rangeEnd = Math.min(total, page * pageSize)

  const emptyCopy = useMemo(() => {
    if (!connected) {
      return 'No mailbox connected. Ask the platform administrator to connect Microsoft 365 or Gmail.'
    }
    if (search) return 'No messages match your search.'
    return `No messages in ${folder}.`
  }, [connected, folder, search])

  async function handleSync() {
    setSyncing(true)
    try {
      const { data } = await cmsAxios.post('/mailbox/sync', { limit: 50 })
      await loadStatus()
      await loadMessages()
      if (data?.success) {
        toast.success(data.message || 'Mailbox synced.', 'Synced')
      } else {
        toast.error(
          data?.message ||
            'No mailbox connected. Ask the platform administrator to connect Microsoft 365 or Gmail.',
        )
      }
    } catch (err) {
      toast.error(err.message || 'Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  async function openMessage(row) {
    try {
      const { data } = await cmsAxios.get(`/mailbox/messages/${row.id}`)
      setSelected(data?.data || row)
      setMessages((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, seen: true } : item,
        ),
      )
    } catch (err) {
      toast.error(err.message || 'Could not open message')
    }
  }

  async function handleCompose(event) {
    event.preventDefault()
    if (
      toastIfInvalid(toast, [
        {
          ok: isValidEmail(compose.to),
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
      const { data } = await cmsAxios.post('/mailbox/messages', {
        to: compose.to.trim(),
        subject: compose.subject.trim(),
        text: compose.text.trim(),
      })
      setComposeOpen(false)
      setCompose(emptyCompose)
      toast.success(data?.message || 'Email sent.', 'Sent')
      setFolder('sent')
      setPage(1)
      await loadStatus()
      await loadMessages()
    } catch (err) {
      toast.error(err.message || 'Could not send email')
    } finally {
      setBusy(false)
    }
  }

  async function confirmPendingAction() {
    if (!pendingAction?.id) return
    setBusy(true)
    try {
      if (pendingAction.type === 'trash' || pendingAction.type === 'delete') {
        const { data } = await cmsAxios.delete(
          `/mailbox/messages/${pendingAction.id}`,
        )
        toast.success(data?.message || 'Message removed.', 'Removed')
      } else if (pendingAction.type === 'archive') {
        const { data } = await cmsAxios.patch(
          `/mailbox/messages/${pendingAction.id}`,
          { folder: 'archive' },
        )
        toast.success(data?.message || 'Message archived.', 'Archived')
      } else if (pendingAction.type === 'restore') {
        const { data } = await cmsAxios.patch(
          `/mailbox/messages/${pendingAction.id}`,
          { folder: 'inbox' },
        )
        toast.success(data?.message || 'Message restored.', 'Restored')
      }
      setPendingAction(null)
      setSelected(null)
      await loadStatus()
      await loadMessages()
    } catch (err) {
      toast.error(err.message || 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  const confirmCopy = useMemo(() => {
    if (!pendingAction) return null
    if (pendingAction.type === 'delete') {
      return (
        <>
          Do you really want to permanently delete{' '}
          <strong>{pendingAction.label}</strong>?
        </>
      )
    }
    if (pendingAction.type === 'trash') {
      return (
        <>
          Do you really want to move{' '}
          <strong>{pendingAction.label}</strong> to Trash?
        </>
      )
    }
    if (pendingAction.type === 'archive') {
      return (
        <>
          Do you really want to archive{' '}
          <strong>{pendingAction.label}</strong>?
        </>
      )
    }
    return (
      <>
        Do you really want to restore{' '}
        <strong>{pendingAction.label}</strong> to Inbox?
      </>
    )
  }, [pendingAction])

  return (
    <div className="cms-mailbox">
      <div className="cms-mailbox__header">
        <div>
          <h1 className="cms-mailbox__title">Inbox</h1>
          <p className="cms-mailbox__intro">
            View and manage incoming company emails for{' '}
            {status?.meta?.address || 'hr@bladefintechnologies.com'}.
          </p>
        </div>
        <div className="cms-mailbox__header-actions">
          <button
            type="button"
            className="cms-home__ghost-btn"
            onClick={handleSync}
            disabled={syncing}
          >
            <AppIcon icon="lucide:refresh-cw" size={15} />
            {syncing ? 'Syncing…' : 'Sync'}
          </button>
          <button
            type="button"
            className="cms-shell__btn cms-shell__btn--primary"
            onClick={() => {
              setCompose(emptyCompose)
              setComposeOpen(true)
            }}
          >
            <AppIcon icon="lucide:pen-square" size={15} />
            <span>Compose</span>
          </button>
        </div>
      </div>

      <div
        className={`cms-mailbox__status${connected ? '' : ' is-offline'}`}
        role="status"
      >
        <span className="cms-mailbox__status-dot" aria-hidden="true" />
        <span>
          {connected
            ? `Connected · ${providerLabel(status?.meta?.provider)} · ${
                status?.meta?.address || ''
              } · Owner ${status?.meta?.owner || 'HR'}`
            : status?.message ||
              'No mailbox connected. Ask the platform administrator to connect Microsoft 365 or Gmail.'}
        </span>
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
              onClick={() => {
                setFolder(item.id)
                setPage(1)
              }}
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

      <CmsContentAreaLoader loading={contentLoading}>
        <div className="cms-mailbox__table-wrap">
          <table className="cms-mailbox__table">
            <thead>
              <tr>
                <th>Date</th>
                <th>From</th>
                <th>Mailbox</th>
                <th>Mailbox owner</th>
                <th>Provider</th>
                <th>Subject</th>
                <th>Direction</th>
                <th>Linked</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!messages.length ? (
                <tr>
                  <td colSpan={9}>
                    <div className="cms-mailbox__empty">{emptyCopy}</div>
                  </td>
                </tr>
              ) : (
                messages.map((row) => (
                  <tr
                    key={row.id}
                    className={row.seen ? '' : ' is-unread'}
                  >
                    <td>{formatDate(row.date)}</td>
                    <td>
                      <div>{fromLabel(row.from)}</div>
                      <div style={{ color: '#6b7c7e', fontSize: '0.75rem' }}>
                        {row.from?.address || ''}
                      </div>
                    </td>
                    <td>{row.mailbox || '—'}</td>
                    <td>{row.mailboxOwner || 'HR'}</td>
                    <td>
                      <span className="cms-mailbox__badge">
                        {providerLabel(row.provider)}
                      </span>
                    </td>
                    <td>{row.subject || '(no subject)'}</td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {row.direction || '—'}
                    </td>
                    <td>{row.linkedLeadId ? 'Lead' : '—'}</td>
                    <td>
                      <div className="cms-mailbox__actions">
                        <button
                          type="button"
                          className="cms-mailbox__icon-btn"
                          aria-label="Open"
                          onClick={() => openMessage(row)}
                        >
                          <AppIcon icon="lucide:eye" size={14} />
                        </button>
                        {folder !== 'archive' ? (
                          <button
                            type="button"
                            className="cms-mailbox__icon-btn"
                            aria-label="Archive"
                            onClick={() =>
                              setPendingAction({
                                type: 'archive',
                                id: row.id,
                                label: row.subject || '(no subject)',
                              })
                            }
                          >
                            <AppIcon icon="lucide:archive" size={14} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="cms-mailbox__icon-btn"
                            aria-label="Restore"
                            onClick={() =>
                              setPendingAction({
                                type: 'restore',
                                id: row.id,
                                label: row.subject || '(no subject)',
                              })
                            }
                          >
                            <AppIcon icon="lucide:undo-2" size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="cms-mailbox__icon-btn is-danger"
                          aria-label={
                            folder === 'trash' ? 'Delete forever' : 'Move to trash'
                          }
                          onClick={() =>
                            setPendingAction({
                              type: folder === 'trash' ? 'delete' : 'trash',
                              id: row.id,
                              label: row.subject || '(no subject)',
                            })
                          }
                        >
                          <AppIcon icon="lucide:trash-2" size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CmsContentAreaLoader>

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
        onPageChange={setPage}
        onLimitChange={(next) => {
          setPageSize(next)
          setPage(1)
        }}
      />

      {composeOpen ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <form
            className="cms-rbac__modal cms-mailbox__compose"
            noValidate
            onSubmit={handleCompose}
          >
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Compose</h2>
                <p className="cms-rbac__modal-sub">
                  Send from {status?.meta?.address || 'hr@bladefintechnologies.com'}
                </p>
              </div>
              <button
                type="button"
                className="cms-rbac__modal-close"
                aria-label="Close"
                onClick={() => setComposeOpen(false)}
              >
                <AppIcon icon="lucide:x" size={16} />
              </button>
            </div>
            <div className="cms-home__grid">
              <label
                className={`cms-home__field${compose.to ? ' is-filled' : ''}`}
              >
                <input
                  className="cms-home__input"
                  type="email"
                  value={compose.to}
                  placeholder=" "
                  onChange={(e) =>
                    setCompose((prev) => ({ ...prev, to: e.target.value }))
                  }
                />
                <span className="cms-home__label">To</span>
              </label>
              <label
                className={`cms-home__field${
                  compose.subject ? ' is-filled' : ''
                }`}
              >
                <input
                  className="cms-home__input"
                  value={compose.subject}
                  placeholder=" "
                  onChange={(e) =>
                    setCompose((prev) => ({
                      ...prev,
                      subject: e.target.value,
                    }))
                  }
                />
                <span className="cms-home__label">Subject</span>
              </label>
              <label
                className={`cms-home__field${compose.text ? ' is-filled' : ''}`}
              >
                <textarea
                  className="cms-home__input cms-home__textarea"
                  rows={8}
                  value={compose.text}
                  placeholder=" "
                  onChange={(e) =>
                    setCompose((prev) => ({ ...prev, text: e.target.value }))
                  }
                />
                <span className="cms-home__label">Message</span>
              </label>
            </div>
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn"
                onClick={() => setComposeOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary"
                disabled={busy}
              >
                <span>{busy ? 'Sending…' : 'Send'}</span>
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {selected ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <div className="cms-rbac__modal">
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">
                  {selected.subject || '(no subject)'}
                </h2>
                <p className="cms-rbac__modal-sub">
                  {formatDate(selected.date)}
                </p>
              </div>
              <button
                type="button"
                className="cms-rbac__modal-close"
                aria-label="Close"
                onClick={() => setSelected(null)}
              >
                <AppIcon icon="lucide:x" size={16} />
              </button>
            </div>
            <div className="cms-mailbox__read-meta">
              <div>
                <strong>From:</strong> {fromLabel(selected.from)}{' '}
                {selected.from?.address ? `<${selected.from.address}>` : ''}
              </div>
              <div>
                <strong>Mailbox:</strong> {selected.mailbox || '—'} ·{' '}
                {providerLabel(selected.provider)}
              </div>
            </div>
            <div className="cms-mailbox__read-body">
              {selected.text ||
                (selected.html
                  ? selected.html.replace(/<[^>]+>/g, ' ')
                  : selected.snippet) ||
                'No message body.'}
            </div>
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === 'delete'
            ? 'Delete message'
            : pendingAction?.type === 'trash'
              ? 'Move to Trash'
              : pendingAction?.type === 'archive'
                ? 'Archive message'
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
                : 'Restore'
        }
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmPendingAction}
      />
    </div>
  )
}
