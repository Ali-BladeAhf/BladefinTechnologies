'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppIcon from '../../../components/AppIcon'
import cmsAxios from '../../../store/api/cmsAxios'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsBtnSpinner from '../CmsBtnSpinner'
import { CmsContentAreaLoader } from '../CmsLoader'
import '../../styles/CmsHome.css'
import '../../styles/CmsRbac.css'

const ACTIONS = [
  { key: 'read', label: 'Read' },
  { key: 'write', label: 'Write' },
  { key: 'execute', label: 'Execute' },
]

function PermissionSwitch({ on, onToggle, label }) {
  return (
    <label className="cms-home__toggle-row cms-rbac__perm-toggle">
      <span className="cms-home__toggle">
        <input
          className="cms-home__toggle-input"
          type="checkbox"
          checked={on}
          onChange={onToggle}
          aria-label={label}
        />
        <span className="cms-home__toggle-track" aria-hidden="true" />
      </span>
      <span className="cms-home__toggle-text">{label}</span>
    </label>
  )
}

export default function RolePermissionsManager({ roleId }) {
  const router = useRouter()
  const toast = useToast()
  const [role, setRole] = useState(null)
  const [modules, setModules] = useState([])
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [roleRes, catalogRes] = await Promise.all([
        cmsAxios.get(`/roles/${roleId}`),
        cmsAxios.get('/roles/permissions'),
      ])
      const nextRole = roleRes.data?.data
      setRole(nextRole)
      setSelected([...(nextRole?.permissions || [])])
      setModules(catalogRes.data?.modules || [])
    } catch (err) {
      setError(err.message || 'Failed to load role permissions')
    } finally {
      setLoading(false)
    }
  }, [roleId])

  useEffect(() => {
    load()
  }, [load])

  const resolvedLoadStatus = loading
    ? 'loading'
    : error && !role
      ? 'failed'
      : 'succeeded'
  const hasList =
    Boolean(role) ||
    resolvedLoadStatus === 'succeeded' ||
    resolvedLoadStatus === 'failed'
  const { contentLoading } = useCmsContentLoader({
    hasData: hasList,
    loadStatus: resolvedLoadStatus,
  })

  const isAdminRole = role?.slug === 'admin'

  const dirty = useMemo(() => {
    if (isAdminRole) return false
    const current = [...(role?.permissions || [])].sort().join('|')
    const next = [...selected].sort().join('|')
    return current !== next
  }, [role, selected, isAdminRole])

  function has(module, action) {
    return selected.includes(`${module}.${action}`)
  }

  function toggle(module, action) {
    if (isAdminRole) return
    const key = `${module}.${action}`
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    )
  }

  function selectAll(module) {
    if (isAdminRole) return
    const keys = ACTIONS.map((action) => `${module}.${action.key}`)
    const allOn = keys.every((key) => selected.includes(key))
    setSelected((prev) => {
      if (allOn) return prev.filter((key) => !keys.includes(key))
      const set = new Set(prev)
      keys.forEach((key) => set.add(key))
      return [...set]
    })
  }

  function moduleFullySelected(module) {
    return ACTIONS.every((action) => has(module, action.key))
  }

  async function handleSave() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { data } = await cmsAxios.put(`/roles/${roleId}`, {
        permissions: selected,
      })
      setRole(data?.data || role)
      setSelected([...(data?.data?.permissions || selected)])
      setMessage('Permissions saved.')
      toast.success('Role permissions were saved.', 'Saved')
    } catch (err) {
      const msg =
        err.message ||
        'Role permissions could not be saved. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cms-rbac__perm-page">
      <div className="cms-rbac__perm-top">
        <div>
          <h1 className="cms-rbac__title">
            {contentLoading ? 'Permissions' : role?.name || 'Permissions'}
          </h1>
          <p className="cms-rbac__intro">
            {contentLoading
              ? 'Role access settings for this CMS role.'
              : !role
                ? 'This role could not be loaded.'
                : isAdminRole
                  ? 'Administrator always has full access across every module.'
                  : 'Toggle Read / Write / Execute for each CMS module. Staff on this role pick up changes on their next sign-in.'}
          </p>
        </div>
        <button
          type="button"
          className="cms-shell__btn cms-shell__btn--primary"
          onClick={() => router.push('/cms/access-roles')}
        >
          <span>Back to roles</span>
          <span className="cms-shell__btn-icon" aria-hidden="true">
            <AppIcon icon="lucide:arrow-left" size={13} />
          </span>
        </button>
      </div>

      {contentLoading ? (
        <CmsContentAreaLoader label="Loading permissions" />
      ) : null}

      {!contentLoading && !role ? (
        <p className="cms-home__status is-error">{error || 'Role not found'}</p>
      ) : null}

      {!contentLoading && role ? (
        <>
          {error ? <p className="cms-home__status is-error">{error}</p> : null}

          <div className="cms-rbac__perm-modules">
            {modules.map((mod) => {
              const modActions =
                mod.key === 'dashboard'
                  ? ACTIONS.filter((a) => a.key === 'read')
                  : ACTIONS
              const allOn = modActions.every((a) => has(mod.key, a.key))
              return (
                <section key={mod.key} className="cms-rbac__perm-card">
                  <div className="cms-rbac__perm-card-head">
                    <h3 className="cms-rbac__perm-card-title">{mod.label}</h3>
                    {modActions.length > 1 ? (
                      <button
                        type="button"
                        className={`cms-home__ghost-btn${
                          allOn ? ' is-perm-clear' : ' is-perm-select'
                        }`}
                        onClick={() => selectAll(mod.key)}
                      >
                        <span>{allOn ? 'Clear all' : 'Select all'}</span>
                        <span className="cms-shell__btn-icon" aria-hidden="true">
                          <AppIcon
                            icon={allOn ? 'lucide:eraser' : 'lucide:check-check'}
                            size={13}
                          />
                        </span>
                      </button>
                    ) : null}
                  </div>
                  <div className="cms-home__toggles cms-rbac__perm-toggles">
                    {modActions.map((action) => (
                      <PermissionSwitch
                        key={action.key}
                        label={action.label}
                        on={has(mod.key, action.key)}
                        onToggle={() => toggle(mod.key, action.key)}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>

          <div className="cms-rbac__modal-actions">
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={handleSave}
              disabled={busy || !dirty}
              aria-busy={busy}
            >
              {busy ? <CmsBtnSpinner /> : null}
              <span>{busy ? 'Saving…' : 'Save permissions'}</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}
