'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAppSelector } from '../store/hooks'
import { selectWorkCtaSection } from '../store/slices/work/workCtaSlice'
import '../styles/WorkCTA.css'

gsap.registerPlugin(ScrollTrigger)

export default function WorkCTA() {
  const section = useAppSelector(selectWorkCtaSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const bits = gsap.utils.toArray(
      '.work-cta__title, .work-cta__text, .work-cta__actions',
      root,
    )

    const ctx = gsap.context(() => {
      gsap.set(bits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })

      gsap.to(bits, {
        autoAlpha: 1,
        y: 0,
        duration: reduceMotion ? 0.01 : 0.7,
        stagger: reduceMotion ? 0 : 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: root,
          start: 'top 80%',
          once: true,
        },
      })
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const cta = section.cta || {}

  return (
    <section
      ref={sectionRef}
      className="work-cta"
      id="work-cta"
      aria-labelledby="work-cta-heading"
    >
      <div className="work-cta__inner">
        <h2 id="work-cta-heading" className="work-cta__title">
          {section.title}
        </h2>
        <p className="work-cta__text">{section.text}</p>
        {cta.href && cta.label ? (
          <div className="work-cta__actions">
            <Link className="work-cta__btn" href={cta.href}>
              <span>{cta.label}</span>
              <span className="work-cta__btn-icon" aria-hidden="true">
                <span className="work-cta__btn-arrow">→</span>
              </span>
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  )
}
