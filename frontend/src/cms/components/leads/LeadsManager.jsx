'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AppIcon from '../../../components/AppIcon'
import FormSelect from '../FormSelect'
import cmsAxios from '../../../store/api/cmsAxios'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import CmsPagination from '../CmsPagination'
import {
  ensureLeadNotifications,
  markLeadNotificationRead,
  notifyNewLeads,
} from '../../lib/cmsNotifications'
import { toastIfInvalid } from '../../../lib/formToast'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'
import '../../styles/CmsMailbox.css'
import '../../styles/CmsLeads.css'

/** Auto-refresh leads every 2 minutes */
const LEADS_AUTO_REFRESH_MS = 2 * 60 * 1000

const PAGE_SIZES = [10, 20, 50, 100]

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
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

export default function LeadsManager() {
  const toast = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dayFilter, setDayFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selected, setSelected] = useState(null)
  const [recipientDetailsOpen, setRecipientDetailsOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [replyOpen, setReplyOpen] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [replyCollapsed, setReplyCollapsed] = useState(false)
  const menuRef = useRef(null)
  const replyPanelRef = useRef(null)
  const replyInputRef = useRef(null)
  const prevLeadIdsRef = useRef(null)
  const leadsRef = useRef([])
  const openLeadRef = useRef(async () => {})

  useEffect(() => {
    leadsRef.current = leads
  }, [leads])

  // Reply icon / Reply button: move focus to the reply point
  useEffect(() => {
    if (!replyOpen || replyCollapsed || !selected) return undefined
    const panel = replyPanelRef.current
    if (!panel) return undefined
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    const timer = window.setTimeout(() => {
      replyInputRef.current?.focus({ preventScroll: true })
    }, 220)
    return () => window.clearTimeout(timer)
  }, [replyOpen, replyCollapsed, selected?._id])

  useEffect(() => {
    function onPointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setMenuId(null)
    }
    function scrollCmsTop() {
      document
        .querySelector('.cms-shell__content')
        ?.scrollTo({ top: 0, behavior: 'smooth' })
    }
    function onOpenLeads() {
      setSelected(null)
      setReplyOpen(false)
      setReplyText('')
      setReplyCollapsed(false)
      setMenuId(null)
      scrollCmsTop()
    }
    function onOpenLead(event) {
      const id = String(event?.detail?.id || '').trim()
      if (!id) return
      const match = leadsRef.current.find(
        (lead) => String(lead._id || lead.id) === id,
      )
      if (!match) return
      scrollCmsTop()
      void openLeadRef.current(match)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('cms:open-leads', onOpenLeads)
    window.addEventListener('cms:open-lead', onOpenLead)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('cms:open-leads', onOpenLeads)
      window.removeEventListener('cms:open-lead', onOpenLead)
    }
  }, [])

  // Deep-link from notification drawer: /cms/leads?lead=<id>
  useEffect(() => {
    const status = String(searchParams?.get('status') || 'all').toLowerCase()
    const valid = STATUS_OPTIONS.some((row) => row.value === status)
    setStatusFilter(valid ? status : 'all')
    setDayFilter(String(searchParams?.get('day') || '').trim())

    const leadId = String(searchParams?.get('lead') || '').trim()
    if (!leadId || loading) return
    const match = leads.find((lead) => String(lead._id || lead.id) === leadId)
    if (!match) return
    void openLeadRef.current(match)
    router.replace('/cms/leads', { scroll: false })
  }, [leads, loading, router, searchParams])

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const { data } = await cmsAxios.get('/leads')
      const incoming = data?.data || []
      setLeads(incoming)

      // Keep Leads notifications in sync; also flag brand-new arrivals.
      const nextIds = new Set(
        incoming.map((lead) => String(lead._id || lead.id || '')).filter(Boolean),
      )
      ensureLeadNotifications(incoming)
      if (silent && prevLeadIdsRef.current) {
        const fresh = incoming.filter((lead) => {
          const id = String(lead._id || lead.id || '')
          return id && !prevLeadIdsRef.current.has(id)
        })
        notifyNewLeads(fresh)
      }
      prevLeadIdsRef.current = nextIds
    } catch (err) {
      setError(err.message || 'Leads could not be loaded. Please try again.')
      setLeads([])
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Auto-refresh every 2 minutes (silent — no loader flash)
  useEffect(() => {
    const timer = setInterval(() => load({ silent: true }), LEADS_AUTO_REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false
      if (dayFilter) {
        const key = lead?.createdAt
          ? new Date(lead.createdAt).toISOString().slice(0, 10)
          : ''
        if (key !== dayFilter) return false
      }
      if (!q) return true
      return [
        lead.name,
        lead.email,
        lead.phone,
        lead.company,
        lead.service,
        lead.message,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    })
  }, [leads, query, statusFilter, dayFilter])
  const hasUrlFilter = statusFilter !== 'all' || Boolean(dayFilter)

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1)
  const safePage = Math.min(page, totalPages)
  const rangeStart =
    filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const rangeEnd = Math.min(filtered.length, safePage * pageSize)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  )

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter])

  const { contentLoading } = useCmsContentLoader({
    hasData: !loading || leads.length > 0 || Boolean(error),
    loadStatus: loading ? 'loading' : error ? 'failed' : 'succeeded',
  })

  async function openLead(lead) {
    if (!lead) return
    const id = String(lead._id || lead.id || '')
    setReplyOpen(false)
    setReplyText('')
    setReplyCollapsed(false)
    setMenuId(null)
    setSelected(lead)
    if (id) markLeadNotificationRead(id)

    if (!id || String(lead.status || 'new') !== 'new') return
    try {
      const { data } = await cmsAxios.put(`/leads/${id}`, { status: 'reviewed' })
      const updated = data?.data || { ...lead, status: 'reviewed' }
      setLeads((prev) =>
        prev.map((row) =>
          String(row._id || row.id) === id
            ? { ...row, ...updated, status: 'reviewed' }
            : row,
        ),
      )
      setSelected((prev) =>
        prev && String(prev._id || prev.id) === id
          ? { ...prev, ...updated, status: 'reviewed' }
          : prev,
      )
    } catch {
      // Keep the enquiry New if this account cannot update leads.
    }
  }

  openLeadRef.current = openLead

  async function updateStatus(lead, status) {
    setBusy(true)
    try {
      const { data } = await cmsAxios.put(`/leads/${lead._id || lead.id}`, {
        status,
      })
      toast.success(
        data?.message || 'The lead status was updated successfully.',
        'Lead updated',
      )
      await load()
      if (status !== 'new') {
        markLeadNotificationRead(lead._id || lead.id)
      }
      if (selected && (selected._id || selected.id) === (lead._id || lead.id)) {
        setSelected({ ...selected, status })
      }
    } catch (err) {
      toast.error(
        err.message || 'The lead could not be updated. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setBusy(true)
    try {
      const id = pendingDelete._id || pendingDelete.id
      const { data } = await cmsAxios.delete(`/leads/${id}`)
      setPendingDelete(null)
      setSelected(null)
      setReplyOpen(false)
      setReplyText('')
      toast.success(
        data?.message || 'The lead was deleted successfully.',
        'Lead deleted',
      )
      await load()
    } catch (err) {
      toast.error(
        err.message || 'The lead could not be deleted. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  function closeLeadReply() {
    setReplyOpen(false)
    setReplyCollapsed(false)
    setReplyText('')
  }

  function openLeadReply() {
    if (!selected?.email) {
      toast.error('This lead has no email address.')
      return
    }
    const alreadyOpen = replyOpen && !replyCollapsed
    setReplyOpen(true)
    setReplyCollapsed(false)
    if (!alreadyOpen) setReplyText('')
    if (alreadyOpen) {
      replyPanelRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
      window.setTimeout(() => {
        replyInputRef.current?.focus({ preventScroll: true })
      }, 220)
    }
  }

  async function sendLeadReply(event) {
    event.preventDefault()
    if (!selected?.email) return

    if (
      !toastIfInvalid(toast, [
        {
          ok: Boolean(replyText.trim()),
          message: 'Write your reply before sending.',
        },
      ])
    ) {
      return
    }

    const subject = selected.service
      ? `Re: Your enquiry about ${selected.service}`
      : 'Re: Your enquiry with Bladefin Technologies'

    const quoted = [

      '',
      '---------- Original enquiry ----------',
      `From: ${selected.name || ''} <${selected.email}>`,
      selected.phone ? `Phone: ${selected.phone}` : '',
      selected.service ? `Service: ${selected.service}` : '',
      '',
      selected.message || '',
    ]
      .filter((line, index, arr) => !(line === '' && arr[index - 1] === ''))
      .join('\n')

    setBusy(true)
    try {
      const { data } = await cmsAxios.post('/mailbox/messages', {
        to: selected.email.trim(),
        subject,
        text: `${replyText.trim()}\n${quoted}`,
      })
      closeLeadReply()
      toast.success(
        data?.message || 'Your reply was sent successfully.',
        'Sent',
      )
      if ((selected.status || 'new') === 'new') {
        try {
          await cmsAxios.put(`/leads/${selected._id || selected.id}`, {
            status: 'contacted',
          })
          setSelected((prev) =>
            prev ? { ...prev, status: 'contacted' } : prev,
          )
          setLeads((prev) =>
            prev.map((row) =>
              (row._id || row.id) === (selected._id || selected.id)
                ? { ...row, status: 'contacted' }
                : row,
            ),
          )
        } catch {
          /* reply already sent; status sync can wait */
        }
      }
    } catch (err) {
      toast.error(
        err.message || 'Your reply could not be sent. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (selected) {
    const serviceLine = selected.service
      ? ` about ${selected.service}`
      : ''
    const subject = selected.service
      ? `Enquiry · ${selected.service}`
      : 'Contact enquiry'

    return (
      <div className="cms-rbac">
        <div className="cms-rbac__header">
          <div>
            <h1 className="cms-rbac__title">Lead</h1>
            <p className="cms-rbac__intro">
              {selected.name || selected.email || 'Contact submission'}
            </p>
          </div>
        </div>

        <article className="cms-mailbox__gmail cms-leads-detail">
          <div className="cms-mailbox__gmail-toolbar cms-leads-detail__toolbar" role="toolbar">
            <button
              type="button"
              className="cms-mailbox__gmail-tool"
              aria-label="Back to leads"
              title="Back to leads"
              onClick={() => {
                closeLeadReply()
                setSelected(null)
              }}
            >
              <AppIcon icon="lucide:arrow-left" size={18} />
            </button>
            <span className="cms-mailbox__gmail-tool-spacer" />
            <div className="cms-leads-detail__status">
              <FormSelect
                label="Status"
                value={selected.status || 'new'}
                options={STATUS_OPTIONS.filter((o) => o.value !== 'all')}
                getOptionLabel={(option) => option.label}
                getOptionValue={(option) => option.value}
                onChange={(value) => updateStatus(selected, value)}
              />
            </div>
            <button
              type="button"
              className="cms-mailbox__gmail-tool is-danger"
              aria-label="Delete lead"
              title="Delete lead"
              disabled={busy}
              onClick={() => setPendingDelete(selected)}
            >
              <AppIcon icon="lucide:trash-2" size={17} />
            </button>
          </div>

          <h2 className="cms-mailbox__gmail-subject">{subject}</h2>

          <div className="cms-mailbox__gmail-sender">
            <div className="cms-mailbox__gmail-avatar" aria-hidden="true">
              <AppIcon icon="lucide:user" size={22} strokeWidth={1.75} />
            </div>
            <div className="cms-mailbox__gmail-sender-main">
              <div className="cms-mailbox__gmail-sender-row">
                <span className="cms-mailbox__gmail-sender-name">
                  {selected.name || 'Unknown'}
                </span>
                {selected.email ? (
                  <span className="cms-mailbox__gmail-sender-email">
                    &lt;{selected.email}&gt;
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
                    {selected.name || 'Unknown'}
                    {selected.email ? ` <${selected.email}>` : ''}
                  </div>
                  <div>
                    <span>to:</span> me
                  </div>
                  <div>
                    <span>date:</span> {formatDate(selected.createdAt)}
                  </div>
                  {selected.service ? (
                    <div>
                      <span>service:</span> {selected.service}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="cms-mailbox__gmail-sender-aside">
              <time className="cms-mailbox__gmail-date">
                {formatDate(selected.createdAt)}
              </time>
              {selected.email ? (
                <button
                  type="button"
                  className="cms-mailbox__gmail-tool"
                  aria-label="Reply"
                  title="Reply"
                  disabled={busy}
                  onClick={openLeadReply}
                >
                  <AppIcon icon="lucide:reply" size={17} />
                </button>
              ) : null}
            </div>
          </div>

          <div className="cms-mailbox__gmail-content">
            <div className="cms-mailbox__gmail-body">
              <p className="cms-mailbox__gmail-greeting">Hi team,</p>
              <p className="cms-mailbox__gmail-copy">
                <strong>New contact enquiry.</strong>{' '}
                {selected.name || 'Someone'} sent a message through the website
                {serviceLine}.
              </p>
              <div className="cms-mailbox__gmail-fields">
                {[
                  ['Name', selected.name],
                  ['Email', selected.email],
                  ['Phone', selected.phone],
                  ['Company', selected.company],
                  ['Service', selected.service],
                  ['Message', selected.message],
                  ['Submitted', formatDate(selected.createdAt)],
                ]
                  .filter(([, value]) => value != null && String(value).trim())
                  .map(([label, value]) => (
                    <div key={label} className="cms-mailbox__gmail-field">
                      <div className="cms-mailbox__gmail-field-label">
                        {label}
                      </div>
                      <div className="cms-mailbox__gmail-field-value">
                        {value}
                      </div>
                    </div>
                  ))}
              </div>
              <p className="cms-mailbox__gmail-signoff">
                Thanks,
                <br />
                Bladefin Technologies
              </p>
            </div>
          </div>

          {replyOpen ? (
            <form
              ref={replyPanelRef}
              className={`cms-mailbox__reply-panel${
                replyCollapsed ? ' is-collapsed' : ''
              }`}
              onSubmit={sendLeadReply}
              noValidate
            >
              <div className="cms-mailbox__reply-head">
                <h3 className="cms-mailbox__reply-title">
                  Reply to {selected.name || selected.email}
                </h3>
                <div className="cms-mailbox__reply-head-actions">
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
                  <p className="cms-mailbox__reply-hint">
                    To: {selected.email}
                  </p>
                  <label className="cms-mailbox__reply-field">
                    <textarea
                      ref={replyInputRef}
                      className="cms-mailbox__reply-input"
                      rows={5}
                      placeholder="Write your reply..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                  </label>
                  <div className="cms-mailbox__reply-footer">
                    <p className="cms-mailbox__reply-hint">
                      Sends from hr@bladefintechnologies.com via the dashboard
                      mailbox.
                    </p>
                    <div className="cms-mailbox__reply-actions">
                      <button
                        type="button"
                        className="cms-mailbox__detail-reply"
                        disabled={busy}
                        onClick={closeLeadReply}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="cms-shell__btn cms-shell__btn--primary"
                        disabled={busy}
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
              {selected.email ? (
                <button
                  type="button"
                  className="cms-mailbox__detail-reply"
                  disabled={busy}
                  onClick={openLeadReply}
                >
                  <AppIcon icon="lucide:reply" size={15} />
                  Reply by email
                </button>
              ) : null}
            </div>
          )}
        </article>

        <CmsConfirmDialog
          open={Boolean(pendingDelete)}
          title="Delete lead"
          description={
            pendingDelete ? (
              <>
                This will permanently remove{' '}
                <strong>{pendingDelete.name || pendingDelete.email}</strong>{' '}
                from your leads. This action cannot be undone.
              </>
            ) : null
          }
          confirmLabel="Delete"
          busy={busy}
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      </div>
    )
  }

  return (
    <div className="cms-rbac">
      <div className="cms-rbac__header">
        <div>
          <h1 className="cms-rbac__title">Leads</h1>
          <p className="cms-rbac__intro">
            Review and update contact form submissions from the public site.
          </p>
        </div>
        <div className="cms-rbac__header-actions">
          {hasUrlFilter ? (
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={() => {
                setStatusFilter('all')
                setDayFilter('')
                setPage(1)
                router.replace('/cms/leads', { scroll: false })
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
            onClick={() => {
              setMenuId(null)
              load({ silent: false })
            }}
            disabled={loading}
          >
            <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:refresh-cw" size={13} />
            </span>
          </button>
        </div>
      </div>

      <div className="cms-rbac__filters">
        <label
          className={`cms-home__field cms-rbac__search-field${
            query ? ' is-filled' : ''
          }`}
        >
          <input
            className="cms-home__input"
            value={query}
            placeholder=" "
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="cms-home__label">Search name, email…</span>
        </label>
        <FormSelect
          label="Status"
          value={statusFilter}
          options={STATUS_OPTIONS}
          getOptionLabel={(option) => option.label}
          getOptionValue={(option) => option.value}
          onChange={setStatusFilter}
          fieldClassName="cms-rbac__filter-field"
        />
      </div>

      {error ? <p className="cms-home__status is-error">{error}</p> : null}

      {contentLoading ? (
        <CmsContentAreaLoader label="Loading leads" />
      ) : (
        <div
          className={`cms-rbac__table-wrap cms-leads__table-wrap${
            menuId ? ' is-menu-open' : ''
          }`}
        >
          <table className="cms-rbac__table cms-leads__table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Service</th>
                <th>Status</th>
                <th className="cms-rbac__col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!paged.length ? (
                <tr>
                  <td colSpan={7}>
                    <CmsEmptyState
                      icon="lucide:users"
                      title="No leads yet"
                      description="Contact form submissions will appear here as they arrive."
                    />
                  </td>
                </tr>
              ) : (
                paged.map((lead) => {
                  const id = String(lead._id || lead.id)
                  const unread = String(lead.status || 'new') === 'new'
                  return (
                    <tr
                      key={id}
                      className={unread ? 'is-unread' : undefined}
                      tabIndex={0}
                      onClick={() => {
                        void openLead(lead)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          void openLead(lead)
                        }
                      }}
                    >
                      <td>{formatDate(lead.createdAt)}</td>
                      <td>{lead.name || '—'}</td>
                      <td>{lead.email || '—'}</td>
                      <td>{lead.phone || '—'}</td>
                      <td>{lead.service || '—'}</td>
                      <td style={{ textTransform: 'capitalize' }}>
                        {lead.status || 'new'}
                      </td>
                      <td
                        className="cms-rbac__col-actions"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div
                          className="cms-rbac__menu"
                          ref={menuId === id ? menuRef : null}
                        >
                          <button
                            type="button"
                            className="cms-rbac__menu-btn"
                            aria-label={`Actions for ${lead.name || lead.email || 'lead'}`}
                            aria-expanded={menuId === id}
                            onClick={() =>
                              setMenuId((current) =>
                                current === id ? null : id,
                              )
                            }
                          >
                            <AppIcon icon="lucide:ellipsis" size={16} />
                          </button>
                          {menuId === id ? (
                            <div className="cms-rbac__menu-panel" role="menu">
                              <button
                                type="button"
                                className="cms-rbac__menu-item"
                                role="menuitem"
                                onClick={() => {
                                  void openLead(lead)
                                }}
                                >
                                  <AppIcon icon="lucide:eye" size={15} />
                                  View lead
                                </button>
                              <button
                                type="button"
                                className="cms-rbac__menu-item is-danger"
                                role="menuitem"
                                onClick={() => {
                                  setMenuId(null)
                                  setPendingDelete(lead)
                                }}
                              >
                                <AppIcon icon="lucide:trash-2" size={15} />
                                Delete
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      <CmsPagination
        page={safePage}
        totalPages={totalPages}
        total={filtered.length}
        limit={pageSize}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        pageSizeOptions={PAGE_SIZES}
        itemLabel="leads"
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

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete lead"
        description={
          pendingDelete ? (
            <>
              This will permanently remove{' '}
              <strong>{pendingDelete.name || pendingDelete.email}</strong>{' '}
              from your leads. This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
