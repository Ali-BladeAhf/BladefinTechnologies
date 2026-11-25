'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppIcon from './AppIcon'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/WorkTestimonials.css'

gsap.registerPlugin(ScrollTrigger)

function TestimonialCard({ item }) {
  return (
    <article className="work-voices__card">
      <div className="work-voices__stars" aria-label="5 out of 5 stars">
        {Array.from({ length: 5 }, (_, i) => (
          <AppIcon key={i} icon="mdi:star" size={16} className="work-voices__star" />
        ))}
      </div>

      <p className="work-voices__quote">
        <span className="work-voices__marks" aria-hidden="true">
          “
        </span>
        {item.quote}
      </p>

      <div className="work-voices__divider" aria-hidden="true" />

      <div className="work-voices__person">
        <div className="work-voices__identity">
          <p className="work-voices__name">{item.name}</p>
          <p className="work-voices__role">{item.role}</p>
        </div>
      </div>
    </article>
  )
}

export default function WorkTestimonials() {
  const work = useAppSelector(selectContentData('work')) || {}
  const workTestimonials = work.testimonials || { items: [] }
  const sectionRef = useRef(null)
  const items = workTestimonials.items
  // Duplicate for seamless loop
  const loopItems = [...items, ...items]

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.work-voices__eyebrow, .work-voices__title',
      section,
    )

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 22 })
      gsap.to(introBits, {
        autoAlpha: 1,
        y: 0,
        duration: reduceMotion ? 0.01 : 0.65,
        stagger: reduceMotion ? 0 : 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 80%',
          once: true,
        },
      })
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="work-voices"
      id="work-testimonials"
      aria-labelledby="work-voices-heading"
    >
      <div className="work-voices__inner">
        <header className="work-voices__header">
          <p className="work-voices__eyebrow">
            <span className="work-voices__eyebrow-line" aria-hidden="true" />
            {workTestimonials.eyebrow}
          </p>
          <h2 id="work-voices-heading" className="work-voices__title">
            {workTestimonials.title}
          </h2>
        </header>
      </div>

      <div className="work-voices__marquee" aria-label="Client testimonials">
        <div className="work-voices__track">
          {loopItems.map((item, index) => (
            <TestimonialCard
              key={`${item.id}-${index}`}
              item={item}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
