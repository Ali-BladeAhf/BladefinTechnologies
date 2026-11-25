'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import '../styles/WhatGuidesUs.css'

gsap.registerPlugin(ScrollTrigger)

const guides = [
  {
    id: 'vision',
    label: 'Vision',
    text: 'To be the enterprise partner known for platforms that last, Dynamics 365, Salesforce, cloud, and AI delivered with craft, clarity, and measurable outcomes.',
  },
  {
    id: 'mission',
    label: 'Mission',
    text: 'To take clients from advisory through full implementation and support across Microsoft Dynamics 365, Salesforce, Power Platform, Azure, Copilot, and applied machine learning.',
  },
  {
    id: 'values',
    label: 'Values',
    text: 'Durability over hype, outcomes over jargon, integrity in every engagement, and a client partnership that treats consulting and implementation as one continuous commitment.',
  },
]

function GuideBody({ guide, alignEnd }) {
  return (
    <div className={`guides-tl__body${alignEnd ? ' is-end' : ''}`}>
      <h3 className="guides-tl__label">
        <span className="guides-tl__label-ink">Our </span>
        <span className="guides-tl__label-accent">{guide.label}</span>
      </h3>
      <p className={`guides-tl__text${alignEnd ? ' is-end' : ''}`}>
        {guide.text}
      </p>
    </div>
  )
}

/**
 * Connector drawn ONLY inside the gap row — cannot overlap guide copy.
 * direction: 'ltr' = left rail → right rail; 'rtl' = right → left.
 */
function GapConnector({ direction, leftX, rightX, width, height = 64 }) {
  if (!width || leftX == null || rightX == null) return null

  const r = 16
  const midY = height / 2
  const d =
    direction === 'ltr'
      ? [
          `M ${leftX} 0`,
          `L ${leftX} ${midY - r}`,
          `A ${r} ${r} 0 0 0 ${leftX + r} ${midY}`,
          `L ${rightX - r} ${midY}`,
          `A ${r} ${r} 0 0 1 ${rightX} ${midY + r}`,
          `L ${rightX} ${height}`,
        ].join(' ')
      : [
          `M ${rightX} 0`,
          `L ${rightX} ${midY - r}`,
          `A ${r} ${r} 0 0 1 ${rightX - r} ${midY}`,
          `L ${leftX + r} ${midY}`,
          `A ${r} ${r} 0 0 0 ${leftX} ${midY + r}`,
          `L ${leftX} ${height}`,
        ].join(' ')

  return (
    <svg
      className="guides-tl__gap-svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function WhatGuidesUs() {
  const sectionRef = useRef(null)
  const timelineRef = useRef(null)
  const [rails, setRails] = useState({ leftX: 0, rightX: 0, width: 0 })

  useEffect(() => {
    const root = timelineRef.current
    if (!root) return undefined

    const measure = () => {
      const rootBox = root.getBoundingClientRect()
      const circles = [...root.querySelectorAll('.guides-tl__circle')]
      if (circles.length < 2) {
        const c = circles[0]?.getBoundingClientRect()
        if (c) {
          setRails({
            leftX: c.left + c.width / 2 - rootBox.left,
            rightX: rootBox.width - (c.left + c.width / 2 - rootBox.left),
            width: rootBox.width,
          })
        }
        return
      }

      const leftCircle = circles[0].getBoundingClientRect()
      const rightCircle = circles[1].getBoundingClientRect()

      setRails({
        leftX: leftCircle.left + leftCircle.width / 2 - rootBox.left,
        rightX: rightCircle.left + rightCircle.width / 2 - rootBox.left,
        width: rootBox.width,
      })
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    window.addEventListener('resize', measure)
    const t = window.setTimeout(measure, 100)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      window.clearTimeout(t)
    }
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.guides__eyebrow, .guides__title, .guides__lead',
      section,
    )
    const steps = gsap.utils.toArray('.guides-tl__step-wrap', section)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(steps, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })

      gsap
        .timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            once: true,
          },
        })
        .to(introBits, {
          autoAlpha: 1,
          y: 0,
          duration: reduceMotion ? 0.01 : 0.65,
          stagger: reduceMotion ? 0 : 0.08,
          ease: 'power3.out',
        })

      steps.forEach((step) => {
        gsap.to(step, {
          autoAlpha: 1,
          y: 0,
          duration: reduceMotion ? 0.01 : 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: step,
            start: 'top 88%',
            once: true,
          },
        })
      })
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="guides"
      id="what-guides-us"
      aria-labelledby="guides-heading"
    >
      <div className="guides__atmosphere" aria-hidden="true" />

      <div className="guides__inner">
        <header className="guides__intro">
          <p className="guides__eyebrow">Direction</p>
          <h2 id="guides-heading" className="guides__title">
            What Guides Us
          </h2>
          <p className="guides__lead">
            Our vision sets the horizon, our mission defines how we deliver, and
            our values shape every partnership, from discovery and build to launch
            and beyond.
          </p>
        </header>

        <div className="guides-timeline" ref={timelineRef}>
          {guides.map((guide, index) => {
            const isLeft = index % 2 === 0
            const isLast = index === guides.length - 1
            const gapDirection = isLeft ? 'ltr' : 'rtl'
            const railClass = [
              'guides-tl__rail',
              index === 0 && 'is-first',
              isLast && 'is-last',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <div key={guide.id} className="guides-tl__step-wrap">
                {isLeft ? (
                  <div className="guides-tl__step" id={guide.id}>
                    <div className={railClass}>
                      <div className="guides-tl__circle">{index + 1}</div>
                    </div>
                    <GuideBody guide={guide} alignEnd={false} />
                  </div>
                ) : (
                  <div className="guides-tl__step is-end" id={guide.id}>
                    <GuideBody guide={guide} alignEnd />
                    <div className={railClass}>
                      <div className="guides-tl__circle">{index + 1}</div>
                    </div>
                  </div>
                )}

                {!isLast && (
                  <div className="guides-tl__gap" aria-hidden>
                    <GapConnector
                      direction={gapDirection}
                      leftX={rails.leftX}
                      rightX={rails.rightX}
                      width={rails.width}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
