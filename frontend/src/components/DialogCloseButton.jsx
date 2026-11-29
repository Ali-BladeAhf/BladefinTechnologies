'use client'

import AppIcon from './AppIcon'

/**
 * Form/dialog close control — same lucide:x + soft grey chip as the public navbar.
 */
export default function DialogCloseButton({
  className = '',
  onClick,
  disabled = false,
  label = 'Close',
  ...rest
}) {
  return (
    <button
      type="button"
      className={`dialog-close-btn${className ? ` ${className}` : ''}`}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      {...rest}
    >
      <AppIcon icon="lucide:x" size={16} strokeWidth={2.25} />
    </button>
  )
}
