'use client'

import { createPortal } from 'react-dom'
import AppIcon from '../../components/AppIcon'
import '../styles/CmsHome.css'
import '../styles/CmsRbac.css'

/**
 * Shared CMS confirm dialog — same chrome as Access Roles / Staff.
 */
export default function CmsConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busy = false,
  danger = true,
  onConfirm,
  onCancel,
}) {
  if (!open) return null
  if (typeof document === 'undefined') return null
  const isSignOut = /sign out/i.test(confirmLabel) || /sign out/i.test(title)
  const confirmIcon = isSignOut
    ? 'lucide:log-out'
    : danger
      ? 'lucide:trash-2'
      : 'lucide:check'

  return createPortal(
    <div className="cms-rbac__modal-root" role="dialog" aria-modal="true">
      <div className="cms-rbac__modal">
        <div className="cms-rbac__modal-head">
          <div>
            <h2 className="cms-rbac__modal-title">{title}</h2>
            {description ? (
              <p className="cms-rbac__modal-sub">{description}</p>
            ) : null}
          </div>
        </div>
        <div className="cms-rbac__modal-actions">
          <button
            type="button"
            className="cms-home__ghost-btn is-cancel cms-rbac__action-btn"
            onClick={onCancel}
            disabled={busy}
          >
            <span>{cancelLabel}</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:x" size={13} />
            </span>
          </button>
          <button
            type="button"
            className={
              danger
                ? 'cms-home__danger-btn cms-rbac__action-btn'
                : 'cms-shell__btn cms-shell__btn--primary'
            }
            onClick={onConfirm}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? (
              <span className="cms-rbac__btn-spinner" aria-hidden="true">
                <AppIcon
                  icon="lucide:loader-circle"
                  size={16}
                  className="cms-rbac__btn-spinner-icon"
                />
              </span>
            ) : null}
            <span>{confirmLabel}</span>
            {!busy ? (
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <AppIcon icon={confirmIcon} size={13} />
              </span>
            ) : null}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
