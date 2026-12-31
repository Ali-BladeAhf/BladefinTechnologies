const LOCK_CLASS = 'is-scroll-locked'
const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Spacebar',
])

let lockCount = 0
let frozenY = 0

function preventScroll(event) {
  event.preventDefault()
}

function freezeScroll() {
  if (window.scrollY !== frozenY) window.scrollTo(0, frozenY)
}

function onKeyDown(event) {
  if (SCROLL_KEYS.has(event.key)) event.preventDefault()
}

function bindLock() {
  const html = document.documentElement
  frozenY = window.scrollY || html.scrollTop || 0
  html.classList.add(LOCK_CLASS)
  window.addEventListener('scroll', freezeScroll, { passive: true })
  window.addEventListener('wheel', preventScroll, { passive: false })
  window.addEventListener('touchmove', preventScroll, { passive: false })
  window.addEventListener('keydown', onKeyDown)
}

function unbindLock() {
  document.documentElement.classList.remove(LOCK_CLASS)
  window.removeEventListener('scroll', freezeScroll)
  window.removeEventListener('wheel', preventScroll)
  window.removeEventListener('touchmove', preventScroll)
  window.removeEventListener('keydown', onKeyDown)
}

/** Keep the scrollbar visible and freeze page scroll. Safe under Strict Mode. */
export function lockPageScroll() {
  if (typeof window === 'undefined') return
  lockCount += 1
  if (lockCount === 1) bindLock()
}

export function unlockPageScroll({ force = false } = {}) {
  if (typeof window === 'undefined') return
  if (force) lockCount = 0
  else lockCount = Math.max(0, lockCount - 1)
  if (lockCount === 0) unbindLock()
}
