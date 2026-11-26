'use client'

import AppIcon from './AppIcon'

/**
 * Form/dialog close control — same lucide:x + stroke as the navbar toggle,
 * with a full border (forms) vs the borderless navbar chip.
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
