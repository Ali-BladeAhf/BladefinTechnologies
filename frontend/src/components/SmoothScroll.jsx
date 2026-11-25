'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { ReactLenis, useLenis } from 'lenis/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { LENIS_DURATION, lenisEase } from '../lib/motion'
import 'lenis/dist/lenis.css'

gsap.registerPlugin(ScrollTrigger)

function LenisGsapBridge() {
  const lenis = useLenis()
  const pathname = usePathname()

  useEffect(() => {
    if (!lenis) return

    const onScroll = () => ScrollTrigger.update()
    lenis.on('scroll', onScroll)

    const tick = (time) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenis.off('scroll', onScroll)
      gsap.ticker.remove(tick)
    }
  }, [lenis])

  useEffect(() => {
    if (!lenis) return

    lenis.scrollTo(0, { immediate: true })
    const id = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => cancelAnimationFrame(id)
  }, [pathname, lenis])

  return null
}

export default function SmoothScroll({ children }) {
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (reduceMotion) {
    return children
  }

  return (
    <ReactLenis
      root
      options={{
        autoRaf: false,
        duration: LENIS_DURATION,
        smoothWheel: true,
        touchMultiplier: 1.4,
        easing: lenisEase,
        // Lenis intercepts wheel globally; leave textareas to native scroll.
        prevent: (node) => node instanceof HTMLTextAreaElement,
      }}
    >
      <LenisGsapBridge />
      {children}
    </ReactLenis>
  )
}
