'use client'

import AppIcon from './AppIcon'
import { resolveJobLogoDisplay } from '../cms/config/jobIcons'

/**
 * Renders a job / expertise logo via Iconify (@iconify/react) or local <img>.
 */
export default function JobLogoMark({
  src,
  option,
  size = 28,
  className = '',
  imgClassName = '',
}) {
  const display = option
    ? option.icon
      ? {
          kind: 'iconify',
          icon: option.icon,
          color: option.color || null,
        }
      : option.src
        ? { kind: 'img', src: option.src }
        : null
    : resolveJobLogoDisplay(src)

  if (!display) return null

  if (display.kind === 'iconify') {
    return (
      <AppIcon
        icon={display.icon}
        size={size}
        className={className}
        style={display.color ? { color: display.color } : undefined}
      />
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={imgClassName || className}
      src={display.src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
    />
  )
}
