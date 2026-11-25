'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import AppIcon from '../../components/AppIcon'
import { getBreadcrumbs } from '../config/nav'

export default function CmsHeader({ onMenuClick }) {
  const pathname = usePathname()
  const breadcrumbs = getBreadcrumbs(pathname)

  return (
    <header className="cms-shell__header">
      <div className="cms-shell__header-left">
        <button
          type="button"
          className="cms-shell__menu-btn"
          aria-label="Open navigation"
          onClick={onMenuClick}
        >
          <AppIcon icon="lucide:menu" size={18} />
        </button>

        <nav className="cms-shell__breadcrumbs" aria-label="Breadcrumb">
          <span className="cms-shell__breadcrumb-bullet" aria-hidden="true" />
          <ol className="cms-shell__breadcrumb-list">
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1
              return (
                <li key={`${crumb.label}-${index}`} className="cms-shell__breadcrumb-item">
                  {index > 0 ? (
                    <span className="cms-shell__breadcrumb-sep" aria-hidden="true">
                      /
                    </span>
                  ) : null}
                  {crumb.href && !isLast ? (
                    <Link href={crumb.href} className="cms-shell__breadcrumb-link">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      className="cms-shell__breadcrumb-current"
                      aria-current={isLast ? 'page' : undefined}
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      </div>

      <div className="cms-shell__header-right">
        <Link
          href="/"
          className="cms-shell__btn cms-shell__btn--primary"
          target="_blank"
          rel="noreferrer"
        >
          <span>View site</span>
          <span className="cms-shell__btn-icon" aria-hidden="true">
            <span className="cms-shell__btn-arrow">→</span>
          </span>
        </Link>

        <div className="cms-shell__user" aria-label="Signed-in user placeholder">
          <span className="cms-shell__user-avatar" aria-hidden="true">
            <AppIcon icon="lucide:user" size={14} />
          </span>
          <span className="cms-shell__user-meta">
            <span className="cms-shell__user-name">CMS Admin</span>
            <span className="cms-shell__user-role">Editor</span>
          </span>
        </div>
      </div>
    </header>
  )
}
