'use client'

import Link from 'next/link'
import { useMemo, useState, useEffect } from 'react'
import { getDashboardQuickLinks } from '../../cms/config/nav'
import { getCmsPermissions, getCmsUser } from '../../cms/lib/cmsAuth'

export default function CmsDashboardPage() {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    function refresh() {
      setTick((value) => value + 1)
    }
    window.addEventListener('cms:auth-expired', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('cms:auth-expired', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const quickLinks = useMemo(() => {
    void tick
    return getDashboardQuickLinks(getCmsPermissions(getCmsUser()))
  }, [tick])

  const user = useMemo(() => {
    void tick
    return getCmsUser()
  }, [tick])

  return (
    <div>
      <section className="cms-panel" aria-labelledby="cms-dash-heading">
        <h2 id="cms-dash-heading" className="cms-panel__title">
          Welcome to Bladefin CMS
        </h2>
        <p className="cms-panel__text">
          {user?.roleName
            ? `Signed in as ${user.roleName}. `
            : null}
          Use the sidebar to open only the areas your role can access. Page
          content, catalog, legal, inbox, and media are gated by RBAC
          permissions.
        </p>

        <div className="cms-stat-grid" aria-label="Role summary">
          <div className="cms-stat">
            <p className="cms-stat__label">Role</p>
            <p className="cms-stat__value" style={{ fontSize: '1rem' }}>
              {user?.roleName || user?.role || '—'}
            </p>
          </div>
          <div className="cms-stat">
            <p className="cms-stat__label">Permissions</p>
            <p className="cms-stat__value">
              {Array.isArray(user?.permissions) ? user.permissions.length : '—'}
            </p>
          </div>
          <div className="cms-stat">
            <p className="cms-stat__label">Allowed pages</p>
            <p className="cms-stat__value">{quickLinks.length}</p>
          </div>
          <div className="cms-stat">
            <p className="cms-stat__label">Account</p>
            <p className="cms-stat__value" style={{ fontSize: '0.85rem' }}>
              {user?.email || '—'}
            </p>
          </div>
        </div>
      </section>

      <section
        className="cms-panel"
        style={{ marginTop: '1rem' }}
        aria-labelledby="cms-quick-heading"
      >
        <h2 id="cms-quick-heading" className="cms-panel__title">
          Quick links
        </h2>
        <p className="cms-panel__text" style={{ marginBottom: '0.85rem' }}>
          Only links for modules your role can open are shown.
        </p>
        {quickLinks.length === 0 ? (
          <p className="cms-panel__text">
            No content modules are available for this role.
          </p>
        ) : (
          <ul
            style={{
              margin: 0,
              padding: 0,
              listStyle: 'none',
              display: 'grid',
              gap: '0.45rem',
              gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
            }}
          >
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  style={{
                    display: 'block',
                    padding: '0.65rem 0.8rem',
                    borderRadius: '0.55rem',
                    background: 'var(--color-accent-soft)',
                    border: '1px solid rgba(10, 138, 143, 0.14)',
                    color: 'var(--color-brand)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                  }}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
