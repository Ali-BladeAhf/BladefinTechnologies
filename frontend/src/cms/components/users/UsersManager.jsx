'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import FormSelect from '../FormSelect'
import CmsPagination from '../CmsPagination'
import cmsAxios from '../../../store/api/cmsAxios'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'

const PAGE_SIZES = [10, 20, 50]

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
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

const emptyInvite = { name: '', email: '', roleId: '' }

export default function UsersManager() {
  const [staff, setStaff] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [menuId, setMenuId] = useState(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [removeUser, setRemoveUser] = useState(null)
  const [invite, setInvite] = useState(emptyInvite)
  const [editForm, setEditForm] = useState({
    name: '',
    roleId: '',
    isActive: true,
  })
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const menuRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [staffRes, rolesRes] = await Promise.all([
        cmsAxios.get('/users'),
        cmsAxios.get('/roles', { params: { status: 'active' } }),
      ])
      setStaff(staffRes.data?.data || [])
      setRoles(rolesRes.data?.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load staff')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    function onPointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setMenuId(null)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const roleOptions = useMemo(
    () =>
      roles.map((role) => ({
        value: String(role.id || role._id),
        label: role.name,
      })),
    [roles],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return staff.filter((user) => {
      if (statusFilter === 'active' && !user.isActive) return false
      if (statusFilter === 'inactive' && user.isActive) return false
      if (roleFilter !== 'all' && String(user.roleId) !== roleFilter) return false
      if (!q) return true
      return (
        user.name?.toLowerCase().includes(q) ||
        user.email?.toLowerCase().includes(q) ||
        user.roleName?.toLowerCase().includes(q)
      )
    })
  }, [staff, query, statusFilter, roleFilter])

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter, roleFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1)
  const safePage = Math.min(page, totalPages)
  const rangeStart =
    filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const rangeEnd = Math.min(filtered.length, safePage * pageSize)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  )

  async function handleInvite(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await cmsAxios.post('/users', {
        name: invite.name.trim(),
        email: invite.email.trim(),
        roleId: invite.roleId || undefined,
        sendInvite: true,
      })
      setInviteOpen(false)
      setInvite(emptyInvite)
      await load()
    } catch (err) {
      setError(err.message || 'Could not invite staff')
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!editUser) return
    setBusy(true)
    setError('')
    try {
      await cmsAxios.put(`/users/${editUser.id}`, {
        name: editForm.name.trim(),
        roleId: editForm.roleId || undefined,
        isActive: editForm.isActive,
      })
      setEditUser(null)
      await load()
    } catch (err) {
      setError(err.message || 'Could not update staff')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    if (!removeUser) return
    setBusy(true)
    setError('')
    try {
      await cmsAxios.delete(`/users/${removeUser.id}`)
      setRemoveUser(null)
      await load()
    } catch (err) {
      setError(err.message || 'Could not remove staff')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cms-rbac">
      <div className="cms-rbac__header">
        <div>
          <h1 className="cms-rbac__title">Staff</h1>
          <p className="cms-rbac__intro">
            Manage users with access to the CMS dashboard.
          </p>
        </div>
        <button
          type="button"
          className="cms-shell__btn cms-shell__btn--primary"
          onClick={() => {
            setInvite({
              ...emptyInvite,
              roleId: roleOptions[0]?.value || '',
            })
            setInviteOpen(true)
            setError('')
          }}
        >
          <span>Add staff</span>
          <span className="cms-shell__btn-icon" aria-hidden="true">
            <span className="cms-shell__btn-arrow">→</span>
          </span>
        </button>
      </div>

      <div className="cms-rbac__filters" role="search">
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
            aria-label="Search staff"
            autoComplete="off"
          />
          <span className="cms-home__label">Search staff</span>
        </label>
        <FormSelect
          label="Status"
          value={statusFilter}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
          getOptionLabel={(o) => o.label}
          getOptionValue={(o) => o.value}
          onChange={setStatusFilter}
          fieldClassName="cms-rbac__filter-field"
        />
        <FormSelect
          label="Role"
          value={roleFilter}
          options={[{ value: 'all', label: 'All Roles' }, ...roleOptions]}
          getOptionLabel={(o) => o.label}
          getOptionValue={(o) => o.value}
          onChange={setRoleFilter}
          fieldClassName="cms-rbac__filter-field"
        />
        <button
          type="button"
          className="cms-home__ghost-btn cms-rbac__filters-clear"
          onClick={() => {
            setQuery('')
            setStatusFilter('all')
            setRoleFilter('all')
          }}
          disabled={!query && statusFilter === 'all' && roleFilter === 'all'}
          aria-label="Clear filters"
          title="Clear filters"
        >
          <AppIcon icon="lucide:x" size={16} strokeWidth={2.25} />
        </button>
      </div>

      {error ? <p className="cms-home__status is-error">{error}</p> : null}

      <div className="cms-rbac__table-wrap">
        <table className="cms-rbac__table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last login</th>
              <th className="cms-rbac__col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading staff…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6}>No staff found.</td>
              </tr>
            ) : (
              paged.map((user) => (
                <tr key={user.id}>
                  <td>
                    <span className="cms-rbac__name-cell">
                      <span className="cms-rbac__avatar" aria-hidden="true">
                        {initials(user.name)}
                      </span>
                      {user.name}
                    </span>
                  </td>
                  <td>{user.email}</td>
                  <td>{user.roleName || user.role}</td>
                  <td>
                    <span
                      className={`cms-rbac__status${
                        user.isActive ? '' : ' is-inactive'
                      }`}
                    >
                      <span className="cms-rbac__status-dot" />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>{formatDate(user.lastLoginAt)}</td>
                  <td className="cms-rbac__col-actions">
                    <div
                      className="cms-rbac__menu"
                      ref={menuId === user.id ? menuRef : null}
                    >
                      <button
                        type="button"
                        className="cms-rbac__menu-btn"
                        aria-label={`Actions for ${user.name}`}
                        aria-expanded={menuId === user.id}
                        onClick={() =>
                          setMenuId((current) =>
                            current === user.id ? null : user.id,
                          )
                        }
                      >
                        <AppIcon icon="lucide:ellipsis" size={16} />
                      </button>
                      {menuId === user.id ? (
                        <div className="cms-rbac__menu-panel" role="menu">
                          <button
                            type="button"
                            className="cms-rbac__menu-item"
                            onClick={() => {
                              setMenuId(null)
                              setEditUser(user)
                              setEditForm({
                                name: user.name || '',
                                roleId: user.roleId ? String(user.roleId) : '',
                                isActive: user.isActive !== false,
                              })
                            }}
                          >
                            <AppIcon icon="lucide:pencil" size={15} />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="cms-rbac__menu-item is-danger"
                            onClick={() => {
                              setMenuId(null)
                              setRemoveUser(user)
                            }}
                          >
                            <AppIcon icon="lucide:trash-2" size={15} />
                            Remove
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

      <CmsPagination
        page={safePage}
        totalPages={totalPages}
        total={filtered.length}
        limit={pageSize}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        pageSizeOptions={PAGE_SIZES}
        itemLabel="staff"
        disabled={loading}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setPageSize(next)
          setPage(1)
        }}
      />

      {inviteOpen ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <form className="cms-rbac__modal" onSubmit={handleInvite}>
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Add staff</h2>
                <p className="cms-rbac__modal-sub">
                  An email with a 30-minute OTP will be sent. The staff member
                  verifies the code, sets their password, then signs in.
                </p>
              </div>
              <button
                type="button"
                className="cms-rbac__modal-close"
                aria-label="Close"
                onClick={() => setInviteOpen(false)}
              >
                <AppIcon icon="lucide:x" size={16} />
              </button>
            </div>
            <label
              className={`cms-home__field${invite.name ? ' is-filled' : ''}`}
            >
              <input
                className="cms-home__input"
                value={invite.name}
                placeholder=" "
                onChange={(e) =>
                  setInvite((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
              <span className="cms-home__label">Full name</span>
            </label>
            <label
              className={`cms-home__field${invite.email ? ' is-filled' : ''}`}
            >
              <input
                className="cms-home__input"
                type="email"
                value={invite.email}
                placeholder=" "
                onChange={(e) =>
                  setInvite((prev) => ({ ...prev, email: e.target.value }))
                }
                required
              />
              <span className="cms-home__label">Email</span>
            </label>
            <FormSelect
              label="Role"
              value={invite.roleId}
              options={roleOptions}
              getOptionLabel={(o) => o.label}
              getOptionValue={(o) => o.value}
              onChange={(value) =>
                setInvite((prev) => ({ ...prev, roleId: value }))
              }
            />
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn"
                onClick={() => setInviteOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary"
                disabled={busy}
              >
                <span>{busy ? 'Creating…' : 'Create'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {editUser ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <form className="cms-rbac__modal" onSubmit={handleUpdate}>
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Edit staff</h2>
                <p className="cms-rbac__modal-sub">
                  Update name, role, or active status.
                </p>
              </div>
              <button
                type="button"
                className="cms-rbac__modal-close"
                aria-label="Close"
                onClick={() => setEditUser(null)}
              >
                <AppIcon icon="lucide:x" size={16} />
              </button>
            </div>
            <label
              className={`cms-home__field${editForm.name ? ' is-filled' : ''}`}
            >
              <input
                className="cms-home__input"
                value={editForm.name}
                placeholder=" "
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
              <span className="cms-home__label">Name</span>
            </label>
            <div>
              <p className="cms-rbac__readonly">{editUser.email}</p>
              <p className="cms-rbac__hint">Email cannot be changed.</p>
            </div>
            <FormSelect
              label="Role"
              value={editForm.roleId}
              options={roleOptions}
              getOptionLabel={(o) => o.label}
              getOptionValue={(o) => o.value}
              onChange={(value) =>
                setEditForm((prev) => ({ ...prev, roleId: value }))
              }
            />
            <div className="cms-rbac__toggle-row">
              <button
                type="button"
                className={`cms-rbac__switch${
                  editForm.isActive ? ' is-on' : ''
                }`}
                role="switch"
                aria-checked={editForm.isActive}
                onClick={() =>
                  setEditForm((prev) => ({
                    ...prev,
                    isActive: !prev.isActive,
                  }))
                }
              >
                <span className="cms-rbac__switch-knob" />
              </button>
              <span>Active</span>
            </div>
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn"
                onClick={() => setEditUser(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cms-shell__btn cms-shell__btn--primary"
                disabled={busy}
              >
                <span>{busy ? 'Updating…' : 'Update'}</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {removeUser ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <div className="cms-rbac__modal">
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Remove staff</h2>
                <p className="cms-rbac__modal-sub">
                  Remove <strong>{removeUser.name}</strong> from CMS access?
                  They will lose access immediately.
                </p>
              </div>
            </div>
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn"
                onClick={() => setRemoveUser(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cms-home__danger-btn"
                onClick={handleRemove}
                disabled={busy}
              >
                {busy ? 'Removing…' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
