'use client'

import { Icon } from '@iconify/react'

/**
 * Single icon entry point — Iconify only (`@iconify/react`).
 * Any Iconify collection works, e.g. "heroicons:cloud", "lucide:menu",
 * "simple-icons:dynamics365", "fa6-brands:linkedin".
 */
export default function AppIcon({
  icon,
  size = 16,
  strokeWidth,
  className,
  'aria-hidden': ariaHidden = true,
  ...rest
}) {
  return (
    <Icon
      icon={icon}
      width={size}
      height={size}
      className={className}
      aria-hidden={ariaHidden}
      style={strokeWidth != null ? { strokeWidth } : undefined}
      {...rest}
    />
  )
}
