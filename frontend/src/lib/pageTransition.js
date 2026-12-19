/**
 * Page-transition constants and navigation helpers.
 * Edit the values below to change speed, easing, and overlay colour.
 */

/** Wipe-in / wipe-out duration in ms (keep between 500 and 700). */
export const TRANSITION_WIPE_MS = 500

/** Reduced-motion fade duration in ms. */
export const TRANSITION_FADE_MS = 220

/** Overlay easing — matches the requested cubic-bezier. */
export const TRANSITION_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)'

/** Overlay fill. The existing preloader is a white plane; keep this in sync. */
export const TRANSITION_OVERLAY_COLOR = '#ffffff'

/** Minimum time the overlay stays fully covering during internal navigation. */
export const TRANSITION_MIN_VISIBLE_MS = 400

/** Give up waiting for fonts/images/route paint after this many ms. */
export const TRANSITION_READY_TIMEOUT_MS = 2000

/** First-load session flag already used by SitePreloader. */
export const PRELOADER_SESSION_KEY = 'bladefin-preloader-seen'

const SKIP_PROTOCOLS = /^(mailto:|tel:|sms:|javascript:|data:)/i

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function isFirstLoadPreloaderActive() {
  if (typeof document === 'undefined') return true
  if (document.querySelector('.site-shell.is-booting')) return true
  return Boolean(
    document.querySelector('.site-preloader:not(.site-preloader--transition)'),
  )
}

export function normalizePathname(pathname) {
  if (!pathname) return '/'
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1)
  }
  return pathname
}

export function parseHref(href, base = window.location.href) {
  try {
    return new URL(href, base)
  } catch {
    return null
  }
}

export function isModifiedClick(event) {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  )
}

/**
 * Classify an anchor click so the interceptor can skip, hash-scroll, or transition.
 * @returns {'ignore' | 'hash' | 'same' | 'internal'}
 */
export function classifyAnchor(anchor, currentUrl = window.location.href) {
  if (!(anchor instanceof HTMLAnchorElement)) return 'ignore'
  if (anchor.hasAttribute('download')) return 'ignore'
  if (anchor.target && anchor.target !== '_self') return 'ignore'

  const rawHref = anchor.getAttribute('href')
  if (!rawHref || rawHref === '#') return 'ignore'
  if (SKIP_PROTOCOLS.test(rawHref)) return 'ignore'

  const nextUrl = parseHref(anchor.href, currentUrl)
  const current = parseHref(currentUrl, currentUrl)
  if (!nextUrl || !current) return 'ignore'
  if (nextUrl.origin !== current.origin) return 'ignore'
  if (nextUrl.pathname.startsWith('/cms') || current.pathname.startsWith('/cms')) {
    return 'ignore'
  }

  const samePath =
    normalizePathname(nextUrl.pathname) === normalizePathname(current.pathname) &&
    nextUrl.search === current.search

  if (samePath && nextUrl.hash) return 'hash'
  if (samePath) return 'same'
  return 'internal'
}

export function hrefFromUrl(url) {
  return `${url.pathname}${url.search}${url.hash}`
}

let controller = null

export function setPageTransitionController(nextController) {
  controller = nextController
}

/**
 * Programmatic navigation that plays the same overlay as a link click.
 * Falls back to a hard assignment if the provider is not mounted.
 */
export function navigateWithTransition(href, options = {}) {
  if (controller?.navigate) {
    return controller.navigate(href, options)
  }
  if (typeof window === 'undefined') return undefined
  if (options.replace) {
    window.location.replace(href)
    return undefined
  }
  window.location.assign(href)
  return undefined
}

export function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

export function nextFrames(count = 2) {
  return new Promise((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      resolve()
    }

    const step = (left) => {
      if (left <= 0) {
        done()
        return
      }
      window.requestAnimationFrame(() => step(left - 1))
    }
    step(count)

    // Background tabs and some automation environments throttle rAF.
    window.setTimeout(done, Math.max(32, count * 16))
  })
}

function waitForImage(img) {
  if (img.complete) return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      img.removeEventListener('load', done)
      img.removeEventListener('error', done)
      resolve()
    }
    img.addEventListener('load', done)
    img.addEventListener('error', done)
  })
}

/**
 * Wait until the new route has painted, fonts are ready, and in-flight
 * images/busy placeholders have settled — or until the safety timeout.
 */
export async function waitForRouteReady({
  pathname,
  timeoutMs = TRANSITION_READY_TIMEOUT_MS,
} = {}) {
  const started = Date.now()
  const remaining = () => Math.max(0, timeoutMs - (Date.now() - started))

  const timeout = wait(timeoutMs).then(() => 'timeout')

  const ready = (async () => {
    while (remaining() > 0) {
      if (
        !pathname ||
        normalizePathname(window.location.pathname) === normalizePathname(pathname)
      ) {
        break
      }
      await wait(32)
    }

    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, wait(remaining())])
    }

    const pendingImages = Array.from(document.images).filter((img) => !img.complete)
    if (pendingImages.length) {
      await Promise.race([
        Promise.all(pendingImages.map(waitForImage)),
        wait(remaining()),
      ])
    }

    while (remaining() > 0) {
      const busy = document.querySelector(
        '.site-shell [aria-busy="true"], main[aria-busy="true"]',
      )
      if (!busy) break
      await wait(40)
    }

    await nextFrames(2)
    return 'ready'
  })()

  await Promise.race([ready, timeout])
}
