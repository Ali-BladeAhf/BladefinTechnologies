'use client'

import { useEffect } from 'react'
import { useAppSelector } from '../store/hooks'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { selectSiteFavicon } from '../store/slices/siteSettingsSlice'

const DEFAULT_FAVICON = '/images/logos/favicon-512.png'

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
 * Default is the single brand mark at favicon-512.png.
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

    const iconHref = isDefault ? DEFAULT_FAVICON : href

    upsertIconLink('icon', iconHref, {
      sizes: '512x512',
      type: 'image/png',
    })
    upsertIconLink('shortcut icon', iconHref)
    upsertIconLink('apple-touch-icon', iconHref, { sizes: '512x512' })
  }, [favicon])

  return null
}
