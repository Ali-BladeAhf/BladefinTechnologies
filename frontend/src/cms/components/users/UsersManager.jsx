'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import FormSelect from '../FormSelect'
import CmsPagination from '../CmsPagination'
import cmsAxios from '../../../store/api/cmsAxios'
import { useToast } from '../../../components/toast/ToastProvider'
import { isValidEmail, toastIfInvalid } from '../../../lib/formToast'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import CmsReauthDialog from '../CmsReauthDialog'
import DialogCloseButton from '../../../components/DialogCloseButton'
import { getCmsToken } from '../../lib/cmsAuth'
import { hasFreshReauth } from '../../lib/cmsSession'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'
import '../../../styles/DialogCloseButton.css'

async function deliverStaffInviteMail(inviteMail) {
  if (!inviteMail?.to || !inviteMail?.subject) {
    return { ok: false, message: 'Missing invite email payload.' }
  }
  const token = getCmsToken()
  if (!token) {
    return { ok: false, message: 'Not signed in.' }
  }
  const res = await fetch('/api/cms/send-staff-invite', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(inviteMail),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    return {
      ok: false,
      message: data?.message || `Invite email failed (${res.status})`,
    }
  }
  return { ok: true, messageId: data?.messageId }
}

const PAGE_SIZES = [10, 20, 50, 100]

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
  const toast = useToast()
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
  const [reauthOpen, setReauthOpen] = useState(false)
  const pendingSensitiveRef = useRef(null)
  const menuRef = useRef(null)

  function requireReauth(action) {
    if (hasFreshReauth()) return true
    pendingSensitiveRef.current = action
    setReauthOpen(true)
    return false
  }

  function handleReauthSuccess() {
    setReauthOpen(false)
    const action = pendingSensitiveRef.current
    pendingSensitiveRef.current = null
    // Run the pending action directly — do not requestSubmit (that raced and
    // left Create spinning with no /users request when reauth sat under the modal).
    if (action === 'update') {
      void runUpdate()
    } else if (action === 'remove') {
      void runRemove()
    }
  }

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

  const resolvedLoadStatus = loading
    ? 'loading'
    : error && staff.length === 0
      ? 'failed'
      : 'succeeded'
  const hasList =
    staff.length > 0 ||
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

  const roleOptions = useMemo(
    () =>
      roles
        .filter((role) => role && role.isActive !== false)
        .map((role) => ({
          value: String(role.id || role._id),
          label: role.name,
          slug: role.slug,
        }))
        .filter((role) => role.value && role.value !== 'undefined'),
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

  async function runInvite() {
    const selectedRole = roleOptions.find(
      (option) => option.value === String(invite.roleId || ''),
    )
    if (!selectedRole) {
      toast.error('Please select a valid access role.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { data } = await cmsAxios.post('/users', {
        name: invite.name.trim(),
        email: invite.email.trim(),
        roleId: selectedRole.value,
        role: selectedRole.slug || undefined,
        sendInvite: true,
      })
      setInviteOpen(false)
      setInvite(emptyInvite)
      setError('')

      if (data?.inviteMail) {
        const delivered = await deliverStaffInviteMail(data.inviteMail)
        if (delivered.ok) {
          toast.success(
            'Staff created. Activation OTP email was sent. They can open the link, enter the code, then set a password.',
            data?.resent ? 'Invite resent' : 'Invite sent',
          )
        } else if (data?.inviteOtp) {
          toast.success(
            `Staff saved. Email send failed (${delivered.message}). Share this OTP: ${data.inviteOtp}${
              data?.activateUrl ? ` — ${data.activateUrl}` : ''
            }`,
            'Share this OTP',
          )
        } else {
          toast.error(
            delivered.message ||
              'Staff was created but the activation email could not be sent.',
            'Email not sent',
          )
        }
      } else {
        toast.success(
          data?.message || 'Staff created.',
          data?.inviteQueued || data?.inviteSent ? 'Invite queued' : 'Staff created',
        )
      }

      void load()
    } catch (err) {
      const msg =
        err.message || 'The staff invite could not be sent. Please try again.'
      setError(msg)
      toast.error(msg, 'Invite failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleInvite(event) {
    event.preventDefault()
    const selectedRole = roleOptions.find(
      (option) => option.value === String(invite.roleId || ''),
    )
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(invite.name.trim()), message: 'Name is required.' },
      { ok: Boolean(invite.email.trim()), message: 'Email is required.' },
      {
        ok: !invite.email.trim() || isValidEmail(invite.email),
        message: 'Please enter a valid work email.',
      },
      {
        ok: Boolean(invite.roleId && selectedRole),
        message:
          'Please select a valid access role. Create or activate roles under Access Roles.',
      },
    ])
    if (!ok) return
    // Invite does not require step-up reauth — that dialog was stacking under
    // this modal and blocked POST /users entirely (Create looked stuck).
    await runInvite()
  }

  async function runUpdate() {
    if (!editUser) return
    const selectedRole = roleOptions.find(
      (option) => option.value === String(editForm.roleId || ''),
    )
    if (!selectedRole) {
      toast.error('Please select a valid access role.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { data } = await cmsAxios.put(`/users/${editUser.id}`, {
        name: editForm.name.trim(),
        roleId: selectedRole.value,
        role: selectedRole.slug || undefined,
        isActive: editForm.isActive,
      })
      setEditUser(null)
      await load()
      toast.success(
        data?.message || 'The staff member was updated successfully.',
        'Staff updated',
      )
    } catch (err) {
      const msg =
        err.message ||
        'The staff member could not be updated. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!editUser) return
    const selectedRole = roleOptions.find(
      (option) => option.value === String(editForm.roleId || ''),
    )
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(editForm.name.trim()), message: 'Staff name is required.' },
      {
        ok: Boolean(editForm.roleId && selectedRole),
        message:
          'Please select a valid access role. Create or activate roles under Access Roles.',
      },
    ])
    if (!ok) return
    if (!requireReauth('update')) return
    await runUpdate()
  }

  async function runRemove() {
    if (!removeUser) return
    setBusy(true)
    setError('')
    try {
      const { data } = await cmsAxios.delete(`/users/${removeUser.id}`)
      setRemoveUser(null)
      await load()
      toast.success(
        data?.message || 'The staff member was removed successfully.',
        'Staff removed',
      )
    } catch (err) {
      const msg =
        err.message ||
        'The staff member could not be removed. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    if (!removeUser) return
    if (!requireReauth('remove')) return
    await runRemove()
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
          disabled={contentLoading}
          onClick={async () => {
            setError('')
            try {
              const rolesRes = await cmsAxios.get('/roles', {
                params: { status: 'active' },
              })
              const nextRoles = rolesRes.data?.data || []
              setRoles(nextRoles)
              const firstId = String(
                nextRoles.find((role) => role?.isActive !== false)?.id ||
                  nextRoles.find((role) => role?.isActive !== false)?._id ||
                  '',
              )
              setInvite({
                ...emptyInvite,
                roleId: firstId && firstId !== 'undefined' ? firstId : '',
              })
            } catch (err) {
              toast.error(
                err.message ||
                  'Access roles could not be loaded. Please try again.',
              )
              setInvite({ ...emptyInvite })
            }
            setInviteOpen(true)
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
      </div>

      {error && !contentLoading ? (
        <p className="cms-home__status is-error">{error}</p>
      ) : null}

      {contentLoading ? (
        <CmsContentAreaLoader label="Loading staff" />
      ) : (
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
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <CmsEmptyState
                      icon="lucide:users"
                      title="No staff found"
                      description="Invite a teammate to give them access to the CMS."
                    />
                  </td>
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
                                  roleId: user.roleId
                                    ? String(user.roleId)
                                    : '',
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
                              Delete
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
        page={safePage}
        totalPages={totalPages}
        total={filtered.length}
        limit={pageSize}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        pageSizeOptions={PAGE_SIZES}
        itemLabel="staff"
        disabled={contentLoading}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setPageSize(next)
          setPage(1)
        }}
      />

      {inviteOpen ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <form
            id="cms-staff-invite-form"
            className="cms-rbac__modal"
            noValidate
            onSubmit={handleInvite}
          >
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Add staff</h2>
                <p className="cms-rbac__modal-sub">
                  Choose an active Access Role (not an Open Role / job title).
                  An email with a 30-minute OTP will be sent so they can verify
                  and set a password.
                </p>
              </div>
              <DialogCloseButton
                className="cms-rbac__modal-close"
                label="Close"
                onClick={() => setInviteOpen(false)}
              />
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
            {error ? (
              <p className="cms-home__status is-error" role="alert">
                {error}
              </p>
            ) : null}
            <div className="cms-rbac__modal-actions">
              <button
                type="button"
                className="cms-home__ghost-btn is-cancel"
                onClick={() => {
                  setError('')
                  setInviteOpen(false)
                }}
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
                <span>{busy ? 'Creating…' : 'Create'}</span>
                {busy ? (
                  <span className="cms-rbac__btn-spinner" aria-hidden="true">
                    <AppIcon
                      icon="lucide:loader-circle"
                      size={16}
                      className="cms-rbac__btn-spinner-icon"
                    />
                  </span>
                ) : (
                  <span className="cms-shell__btn-icon" aria-hidden="true">
                    <span className="cms-shell__btn-arrow">→</span>
                  </span>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {editUser ? (
        <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
          <form
            id="cms-staff-edit-form"
            className="cms-rbac__modal"
            noValidate
            onSubmit={handleUpdate}
          >
            <div className="cms-rbac__modal-head">
              <div>
                <h2 className="cms-rbac__modal-title">Edit staff</h2>
                <p className="cms-rbac__modal-sub">
                  Update name, role, or active status.
                </p>
              </div>
              <DialogCloseButton
                className="cms-rbac__modal-close"
                label="Close"
                onClick={() => setEditUser(null)}
              />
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
                className="cms-home__ghost-btn is-cancel"
                onClick={() => setEditUser(null)}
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

      <CmsConfirmDialog
        open={Boolean(removeUser)}
        title="Delete staff member"
        description={
          removeUser ? (
            <>
              This will revoke CMS access for{' '}
              <strong>{removeUser.name}</strong> immediately. They will no
              longer be able to sign in.
            </>
          ) : null
        }
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setRemoveUser(null)}
        onConfirm={handleRemove}
      />

      {/* Always last + higher z-index so it never sits under Add/Edit staff. */}
      <CmsReauthDialog
        open={reauthOpen}
        onCancel={() => {
          setReauthOpen(false)
          pendingSensitiveRef.current = null
        }}
        onSuccess={handleReauthSuccess}
      />
    </div>
  )
}
