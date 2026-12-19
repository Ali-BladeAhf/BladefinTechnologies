'use client'

import AppIcon from '../../components/AppIcon'
import '../styles/CmsBtnSpinner.css'

/** Inline button spinner. Pair with the original action icon — never replace it. */
export default function CmsBtnSpinner() {
  return (
    <span className="cms-btn-spinner" aria-hidden="true">
      <AppIcon
        icon="lucide:loader-circle"
        size={16}
        className="cms-btn-spinner__icon"
      />
    </span>
  )
}
