'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import FormSelect from '../FormSelect'
import cmsAxios from '../../../store/api/cmsAxios'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsPagination from '../CmsPagination'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'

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
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selected, setSelected] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await cmsAxios.get('/leads')
      setLeads(data?.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load leads')
      setLeads([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false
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
  }, [leads, query, statusFilter])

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

  async function updateStatus(lead, status) {
    setBusy(true)
    try {
      const { data } = await cmsAxios.put(`/leads/${lead._id || lead.id}`, {
        status,
      })
      toast.success(data?.message || 'Lead updated.', 'Updated')
      await load()
      if (selected && (selected._id || selected.id) === (lead._id || lead.id)) {
        setSelected({ ...selected, status })
      }
    } catch (err) {
      toast.error(err.message || 'Could not update lead')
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
      toast.success(data?.message || 'Lead deleted.', 'Deleted')
      await load()
    } catch (err) {
      toast.error(err.message || 'Could not delete lead')
    } finally {
      setBusy(false)
    }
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
        <button
          type="button"
          className="cms-home__ghost-btn"
          onClick={load}
          disabled={loading}
        >
          <AppIcon icon="lucide:refresh-cw" size={15} />
          Refresh
        </button>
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

      <CmsContentAreaLoader loading={contentLoading}>
        <div className="cms-rbac__table-wrap">
          <table className="cms-rbac__table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Service</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!paged.length ? (
                <tr>
                  <td colSpan={7}>
                    <div className="cms-rbac__empty">
                      No leads yet. Submissions from the contact form will appear
                      here.
                    </div>
                  </td>
                </tr>
              ) : (
                paged.map((lead) => (
                  <tr key={lead._id || lead.id}>
                    <td>{formatDate(lead.createdAt)}</td>
                    <td>{lead.name || '—'}</td>
                    <td>{lead.email || '—'}</td>
                    <td>{lead.phone || '—'}</td>
                    <td>{lead.service || '—'}</td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {lead.status || 'new'}
                    </td>
                    <td>
                      <div className="cms-rbac__row-actions">
                        <button
                          type="button"
                          className="cms-home__ghost-btn"
                          onClick={() => setSelected(lead)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="cms-home__danger-btn"
                          onClick={() => setPendingDelete(lead)}
                        >
                          Delete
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
        page={safePage}
        totalPages={totalPages}
        total={filtered.length}
        limit={pageSize}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        pageSizeOptions={PAGE_SIZES}
        itemLabel="leads"
        disabled={contentLoading}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setPageSize(next)
          setPage(1)
        }}
      />

      {selected ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <div className="cms-rbac__modal">
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">{selected.name}</h2>
                <p className="cms-rbac__modal-sub">
                  {formatDate(selected.createdAt)}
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
            <div className="cms-home__grid">
              <p>
                <strong>Email:</strong> {selected.email || '—'}
              </p>
              <p>
                <strong>Phone:</strong> {selected.phone || '—'}
              </p>
              <p>
                <strong>Service:</strong> {selected.service || '—'}
              </p>
              <p>
                <strong>Message:</strong>
                <br />
                {selected.message || '—'}
              </p>
              <FormSelect
                label="Status"
                value={selected.status || 'new'}
                options={STATUS_OPTIONS.filter((o) => o.value !== 'all')}
                getOptionLabel={(option) => option.label}
                getOptionValue={(option) => option.value}
                onChange={(value) => updateStatus(selected, value)}
              />
            </div>
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn"
                onClick={() => setSelected(null)}
                disabled={busy}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete lead"
        description={
          pendingDelete ? (
            <>
              Do you really want to delete{' '}
              <strong>{pendingDelete.name || pendingDelete.email}</strong>?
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
