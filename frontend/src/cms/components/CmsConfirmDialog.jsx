'use client'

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

  return (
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
            className="cms-home__ghost-btn"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={
              danger ? 'cms-home__danger-btn' : 'cms-shell__btn cms-shell__btn--primary'
            }
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
