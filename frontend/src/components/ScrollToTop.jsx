'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useLenis } from 'lenis/react'
import AppIcon from './AppIcon'
import { LENIS_DURATION } from '../lib/motion'
import '../styles/ScrollToTop.css'

/** How far past a section top before it counts as “passed”. */
const SECTION_PASS_OFFSET = 96
/** Show the control after the user has left the first screen. */
const SHOW_AFTER_PX = 320

/**
 * Collect page sections in document order (heroes, content blocks, legal sections).
 * @returns {HTMLElement[]}
 */
function collectSections() {
  const nodes = Array.from(
    document.querySelectorAll(
      [
        '.home-page > section',
        '.legal-wrapper main section',
        'main > section',
        'main > header',
        'main .legal-page__section',
      ].join(', ')
    )
  )

  const seen = new Set()
  return nodes.filter((el) => {
    if (!(el instanceof HTMLElement) || seen.has(el)) return false
    seen.add(el)
    // Skip tiny / hidden nodes
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') {
      return false
    }
    return el.getBoundingClientRect().height >= 48
  })
}

/**
 * Absolute document Y for an element (works with Lenis root scroll).
 * @param {HTMLElement} el
 * @param {number} scrollY
 */
function absoluteTop(el, scrollY) {
  return el.getBoundingClientRect().top + scrollY
}

/**
 * Site-wide control: each click steps one section up; last step reaches the top.
 */
export default function ScrollToTop() {
  const lenis = useLenis()
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)

  const getScrollY = useCallback(() => {
    if (typeof lenis?.scroll === 'number') return lenis.scroll
    return window.scrollY || document.documentElement.scrollTop || 0
  }, [lenis])

  useEffect(() => {
    setVisible(false)
  }, [pathname])

  useEffect(() => {
    const update = () => {
      setVisible(getScrollY() > SHOW_AFTER_PX)
    }

    update()

    if (lenis) {
      lenis.on('scroll', update)
      return () => lenis.off('scroll', update)
    }

    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [lenis, getScrollY, pathname])

  const scrollToY = useCallback(
    (y) => {
      const target = Math.max(0, y)
      if (lenis) {
        lenis.scrollTo(target, { duration: LENIS_DURATION * 0.85 })
      } else {
        window.scrollTo({ top: target, behavior: 'smooth' })
      }
    },
    [lenis]
  )

  const handleClick = useCallback(() => {
    const scrollY = getScrollY()
    const sections = collectSections()

    // Nearest section whose top is above the current viewport (previous step).
    let previous = null
    let previousTop = -Infinity

    for (const el of sections) {
      const top = absoluteTop(el, scrollY)
      if (top < scrollY - SECTION_PASS_OFFSET && top > previousTop) {
        previous = el
        previousTop = top
      }
    }

    if (previous) {
      scrollToY(previousTop - 16)
      return
    }

    // Few/no sections above (e.g. FAQ) — step up by roughly one viewport.
    if (scrollY > SHOW_AFTER_PX) {
      const step = Math.max(280, window.innerHeight * 0.85)
      scrollToY(scrollY - step)
      return
    }

    scrollToY(0)
  }, [getScrollY, scrollToY])

  return (
    <button
      type="button"
      className={`scroll-to-top${visible ? ' is-visible' : ''}`}
      onClick={handleClick}
      aria-label="Scroll up one section"
      title="Scroll up"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <AppIcon icon="lucide:chevron-up" size={22} strokeWidth={2.4} />
    </button>
  )
}
