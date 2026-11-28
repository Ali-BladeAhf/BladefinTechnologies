/**
 * CMS dashboard scrolling helpers (native window / shell scroll).
 */

function getCmsScrollRoot() {
  if (typeof document === 'undefined') return null
  return (
    document.querySelector('.cms-shell__main') ||
    document.scrollingElement ||
    document.documentElement
  )
}

export function scrollCmsToTop({ behavior = 'smooth' } = {}) {
  if (typeof window === 'undefined') return
  const root = getCmsScrollRoot()
  if (root && root !== document.documentElement && root !== document.body) {
    root.scrollTo({ top: 0, left: 0, behavior })
  }
  window.scrollTo({ top: 0, left: 0, behavior })
}

export function scrollCmsToElement(element, { behavior = 'smooth', offset = 88 } = {}) {
  if (!element || typeof window === 'undefined') return
  const root = getCmsScrollRoot()
  const rect = element.getBoundingClientRect()

  if (root && root !== document.documentElement && root !== document.body) {
    const rootRect = root.getBoundingClientRect()
    const nextTop = root.scrollTop + (rect.top - rootRect.top) - offset
    root.scrollTo({ top: Math.max(0, nextTop), left: 0, behavior })
    return
  }

  const nextTop = window.scrollY + rect.top - offset
  window.scrollTo({ top: Math.max(0, nextTop), left: 0, behavior })
}

export function scrollCmsToSelector(selector, options) {
  if (typeof document === 'undefined' || !selector) return
  const run = () => {
    const el = document.querySelector(selector)
    if (el) scrollCmsToElement(el, options)
  }
  // Wait for React to paint the new card / page content.
  window.requestAnimationFrame(() => {
    window.setTimeout(run, 40)
  })
}
