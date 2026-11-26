'use client'

import { useEffect } from 'react'
import { useAppSelector } from '../store/hooks'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { selectSiteFavicon } from '../store/slices/siteSettingsSlice'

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
 * Applies CMS Settings favicon to the document head at runtime.
 */
export default function SiteFavicon() {
  const favicon = useAppSelector(selectSiteFavicon)

  useEffect(() => {
    const href = resolveMediaUrl(favicon)
    if (!href) return

    upsertIconLink('icon', href)
    upsertIconLink('shortcut icon', href)
    upsertIconLink('apple-touch-icon', href)
  }, [favicon])

  return null
}
