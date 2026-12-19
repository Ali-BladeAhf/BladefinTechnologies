'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppIcon from '../../../components/AppIcon'
import FormSelect from '../FormSelect'
import CmsPagination from '../CmsPagination'
import cmsAxios from '../../../store/api/cmsAxios'
import { useToast } from '../../../components/toast/ToastProvider'
import { toastIfInvalid } from '../../../lib/formToast'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsBtnSpinner from '../CmsBtnSpinner'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import DialogCloseButton from '../../../components/DialogCloseButton'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'
import '../../../styles/DialogCloseButton.css'

const PAGE_SIZES = [10, 20, 50, 100]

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

export default function AccessRolesManager() {
  const router = useRouter()
  const toast = useToast()
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('active')
  const [menuId, setMenuId] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editRole, setEditRole] = useState(null)
  const [deleteRole, setDeleteRole] = useState(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const menuRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await cmsAxios.get('/roles', {
        params: { status: 'all' },
      })
      setRoles(data?.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load roles')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const resolvedLoadStatus = loading
    ? 'loading'
    : error && roles.length === 0
      ? 'failed'
      : 'succeeded'
  const hasList =
    roles.length > 0 ||
    resolvedLoadStatus === 'succeeded' ||
    resolvedLoadStatus === 'failed'
  const { contentLoading } = useCmsContentLoader({
    hasData: hasList,
    loadStatus: resolvedLoadStatus,
  })

  useEffect(() => {
    function onPointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setMenuId(null)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return roles.filter((role) => {
      if (filter === 'system' && !role.isSystem) return false
      if (filter === 'custom' && role.isSystem) return false
      if (filter === 'active' && role.isActive === false) return false
      if (filter === 'inactive' && role.isActive !== false) return false
      if (!q) return true
      return (
        role.name?.toLowerCase().includes(q) ||
        role.slug?.toLowerCase().includes(q) ||
        role.description?.toLowerCase().includes(q) ||
        (role.modules || []).some((mod) =>
          String(mod).toLowerCase().includes(q),
        )
      )
    })
  }, [roles, query, filter])

  useEffect(() => {
    setPage(1)
  }, [query, filter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1)
  const safePage = Math.min(page, totalPages)
  const rangeStart =
    filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const rangeEnd = Math.min(filtered.length, safePage * pageSize)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  )

  async function handleCreate(event) {
    event.preventDefault()
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(name.trim()), message: 'Role name is required.' },
    ])
    if (!ok) return
    setBusy(true)
    setError('')
    try {
      const { data } = await cmsAxios.post('/roles', {
        name: name.trim(),
        permissions: [],
      })
      setCreateOpen(false)
      setName('')
      await load()
      toast.success(
        data?.message || 'The access role was created successfully.',
        'Role created',
      )
      const id = data?.data?.id || data?.data?._id
      if (id) router.push(`/cms/access-roles/${id}`)
    } catch (err) {
      const msg =
        err.message || 'The access role could not be created. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleEdit(event) {
    event.preventDefault()
    if (!editRole) return
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(name.trim()), message: 'Role name is required.' },
    ])
    if (!ok) return
    setBusy(true)
    setError('')
    try {
      const { data } = await cmsAxios.put(`/roles/${editRole.id || editRole._id}`, {
        name: name.trim(),
      })
      setEditRole(null)
      setName('')
      await load()
      toast.success(
        data?.message || 'The access role was updated successfully.',
        'Role updated',
      )
    } catch (err) {
      const msg =
        err.message || 'The access role could not be updated. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!deleteRole) return
    setBusy(true)
    setError('')
    try {
      const { data } = await cmsAxios.delete(
        `/roles/${deleteRole.id || deleteRole._id}`,
      )
      setDeleteRole(null)
      await load()
      toast.success(
        data?.message || 'The access role was deleted successfully.',
        'Role deleted',
      )
    } catch (err) {
      const msg =
        err.message || 'The access role could not be deleted. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cms-rbac">
      <div className="cms-rbac__header">
        <div>
          <h1 className="cms-rbac__title">Access Roles</h1>
          <p className="cms-rbac__intro">Manage CMS staff permissions.</p>
        </div>
        <button
          type="button"
          className="cms-shell__btn cms-shell__btn--primary"
          disabled={contentLoading}
          onClick={() => {
            setName('')
            setCreateOpen(true)
            setError('')
          }}
        >
          <span>Create role</span>
          <span className="cms-shell__btn-icon" aria-hidden="true">
            <span className="cms-shell__btn-arrow">→</span>
          </span>
        </button>
      </div>

      <div className="cms-rbac__filters cms-rbac__filters--roles" role="search">
        <label
          className={`cms-home__field cms-rbac__search-field${
            query ? ' is-filled' : ''
          }`}
        >
          <input
            className="cms-home__input"
            type="text"
            value={query}
            placeholder=" "
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search roles"
            autoComplete="off"
          />
          <span className="cms-home__label">Search roles</span>
        </label>
        <FormSelect
          label="Filter"
          value={filter}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'all', label: 'All Roles' },
            { value: 'system', label: 'System' },
            { value: 'custom', label: 'Custom' },
            { value: 'inactive', label: 'Inactive' },
          ]}
          getOptionLabel={(o) => o.label}
          getOptionValue={(o) => o.value}
          onChange={setFilter}
          fieldClassName="cms-rbac__filter-field"
        />
      </div>

      {error && !contentLoading ? (
        <p className="cms-home__status is-error">{error}</p>
      ) : null}

      {contentLoading ? (
        <CmsContentAreaLoader label="Loading access roles" />
      ) : (
        <div className="cms-rbac__table-wrap">
          <table className="cms-rbac__table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Modules</th>
                <th>Permissions</th>
                <th>Staff</th>
                <th>Status</th>
                <th className="cms-rbac__col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <CmsEmptyState
                      icon="lucide:shield"
                      title="No roles found"
                      description="Create an access role to control what staff can manage."
                    />
                  </td>
                </tr>
              ) : (
                paged.map((role) => {
                  const id = role.id || role._id
                  const modules = role.modules?.length
                    ? role.modules.join(', ')
                    : '—'
                  return (
                    <tr key={id}>
                      <td>
                        <span className="cms-rbac__name-cell">
                          <span className="cms-rbac__name-icon" aria-hidden="true">
                            <AppIcon icon="lucide:shield" size={15} />
                          </span>
                          {role.name}
                        </span>
                      </td>
                      <td>
                        <span className="cms-rbac__modules" title={modules}>
                          {modules}
                        </span>
                      </td>
                      <td>
                        {role.permissionCount ?? role.permissions?.length ?? 0}
                      </td>
                      <td>{role.staffCount ?? 0}</td>
                      <td>
                        <span
                          className={`cms-rbac__status${
                            role.isActive === false ? ' is-inactive' : ''
                          }`}
                        >
                          <span className="cms-rbac__status-dot" />
                          {role.isActive === false ? 'Inactive' : 'Active'}
                        </span>
                      </td>
                      <td className="cms-rbac__col-actions">
                        <div
                          className="cms-rbac__menu"
                          ref={menuId === id ? menuRef : null}
                        >
                          <button
                            type="button"
                            className="cms-rbac__menu-btn"
                            aria-label={`Actions for ${role.name}`}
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
                                onClick={() => {
                                  setMenuId(null)
                                  router.push(`/cms/access-roles/${id}`)
                                }}
                              >
                                <AppIcon icon="lucide:key-round" size={15} />
                                Permissions
                              </button>
                              <button
                                type="button"
                                className="cms-rbac__menu-item"
                                onClick={() => {
                                  setMenuId(null)
                                  setEditRole(role)
                                  setName(role.name || '')
                                }}
                              >
                                <AppIcon icon="lucide:pencil" size={15} />
                                Edit
                              </button>
                              {role.slug !== 'admin' ? (
                                <button
                                  type="button"
                                  className="cms-rbac__menu-item is-danger"
                                  onClick={() => {
                                    setMenuId(null)
                                    setDeleteRole(role)
                                  }}
                                >
                                  <AppIcon icon="lucide:trash-2" size={15} />
                                  Delete
                                </button>
                              ) : null}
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
        itemLabel="roles"
        disabled={contentLoading}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setPageSize(next)
          setPage(1)
        }}
      />

      {createOpen ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <form className="cms-rbac__modal" noValidate onSubmit={handleCreate}>
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Create access role</h2>
                <p className="cms-rbac__modal-sub">
                  Add a new role for CMS staff. You can set permissions next.
                </p>
              </div>
              <DialogCloseButton
                className="cms-rbac__modal-close"
                label="Close"
                onClick={() => setCreateOpen(false)}
              />
            </div>
            <label className={`cms-home__field${name ? ' is-filled' : ''}`}>
              <input
                className="cms-home__input"
                value={name}
                placeholder=" "
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
              <span className="cms-home__label">Name</span>
            </label>
            <p className="cms-rbac__hint">e.g. Support Agent</p>
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn is-cancel"
                onClick={() => setCreateOpen(false)}
              >
                <span>Cancel</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <AppIcon icon="lucide:x" size={13} />
                </span>
              </button>
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary"
                disabled={busy}
                aria-busy={busy}
              >
                {busy ? <CmsBtnSpinner /> : null}
                <span>{busy ? 'Creating…' : 'Create'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {editRole ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <form className="cms-rbac__modal" noValidate onSubmit={handleEdit}>
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Edit role</h2>
                <p className="cms-rbac__modal-sub">Update the role display name.</p>
              </div>
              <DialogCloseButton
                className="cms-rbac__modal-close"
                label="Close"
                onClick={() => setEditRole(null)}
              />
            </div>
            <label className={`cms-home__field${name ? ' is-filled' : ''}`}>
              <input
                className="cms-home__input"
                value={name}
                placeholder=" "
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
              <span className="cms-home__label">Name</span>
            </label>
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn is-cancel"
                onClick={() => setEditRole(null)}
              >
                <span>Cancel</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <AppIcon icon="lucide:x" size={13} />
                </span>
              </button>
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary"
                disabled={busy}
                aria-busy={busy}
              >
                {busy ? <CmsBtnSpinner /> : null}
                <span>{busy ? 'Saving…' : 'Update'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <CmsConfirmDialog
        open={Boolean(deleteRole)}
        title="Delete access role"
        description={
          deleteRole ? (
            <>
              This will permanently delete the{' '}
              <strong>{deleteRole.name}</strong> role. Reassign any staff using
              this role before continuing.
            </>
          ) : null
        }
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setDeleteRole(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
