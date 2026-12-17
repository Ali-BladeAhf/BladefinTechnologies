'use client'

import { useEffect } from 'react'
import { useAppSelector } from '../store/hooks'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { selectSiteFavicon } from '../store/slices/siteSettingsSlice'

const DEFAULT_ICONS = [
  {
    rel: 'icon',
    href: '/images/logos/favicon-48.png',
    attrs: { sizes: '48x48', type: 'image/png' },
  },
  {
    rel: 'icon',
    href: '/images/logos/favicon-32.png',
    attrs: { sizes: '32x32', type: 'image/png' },
  },
  {
    rel: 'icon',
    href: '/images/logos/favicon-192.png',
    attrs: { sizes: '192x192', type: 'image/png' },
  },
  {
    rel: 'apple-touch-icon',
    href: '/images/logos/apple-touch-icon.png',
    attrs: { sizes: '180x180' },
  },
]

function upsertIconLink(rel, href, attrs = {}) {
  if (!href) return
  const selector = Object.entries({ rel, ...attrs })
    .map(([key, value]) => `[${key}="${CSS.escape(String(value))}"]`)
    .join('')
  let link = document.head.querySelector(`link${selector}`)
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', rel)
    Object.entries(attrs).forEach(([key, value]) => {
      link.setAttribute(key, String(value))
    })
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

/**
 * Keeps document icons aligned with CMS Settings when a custom favicon is set.
 * Defaults stay on the brand 48×48 PNG Google prefers for Search.
 */
export default function SiteFavicon() {
  const favicon = useAppSelector(selectSiteFavicon)

  useEffect(() => {
    const href = resolveMediaUrl(favicon)
    const isDefault =
      !href ||
      href.includes('/images/logos/favicon') ||
      href.endsWith('/favicon.ico') ||
      href.endsWith('/favicon.svg')

    if (isDefault) {
      DEFAULT_ICONS.forEach(({ rel, href: iconHref, attrs }) => {
        upsertIconLink(rel, iconHref, attrs)
      })
      upsertIconLink('shortcut icon', '/images/logos/favicon-48.png')
      return
    }

    upsertIconLink('icon', href, { sizes: '48x48', type: 'image/png' })
    upsertIconLink('shortcut icon', href)
    upsertIconLink('apple-touch-icon', href, { sizes: '180x180' })
  }, [favicon])

  return null
}
