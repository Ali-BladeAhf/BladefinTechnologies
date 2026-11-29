'use client'

import AppIcon from '../../components/AppIcon'
import '../styles/CmsEmptyState.css'

/**
 * Shared CMS empty state — matches the notification drawer empty pattern
 * (icon in rounded square, bold title, muted subtitle).
 */
export default function CmsEmptyState({
  icon = 'lucide:inbox',
  title = 'Nothing here yet',
  description,
  className = '',
  compact = false,
}) {
  return (
    <div
      className={`cms-empty${compact ? ' is-compact' : ''}${
        className ? ` ${className}` : ''
      }`}
    >
      <div className="cms-empty__icon" aria-hidden="true">
        <AppIcon icon={icon} size={compact ? 18 : 22} />
      </div>
      <p className="cms-empty__title">{title}</p>
      {description ? <p className="cms-empty__sub">{description}</p> : null}
    </div>
  )
}
