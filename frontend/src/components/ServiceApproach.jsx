'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import ServiceFlowChart from './ServiceFlowChart'
import '../styles/ServiceApproach.css'

gsap.registerPlugin(ScrollTrigger)

const DEFAULT_CYCLE_POINTS = [
  {
    title: 'Process-first design',
    text: 'Map close, procure-to-pay, and inventory flows before configuration so the system mirrors how your teams already operate.',
  },
  {
    title: 'Fit-to-standard with intent',
    text: 'Prefer standard Dynamics 365 patterns, then extend only where the business case and ownership are clear.',
  },
  {
    title: 'Data you can close on',
    text: 'Migration, chart of accounts, and master data are treated as program workstreams, not late-stage cleanup.',
  },
  {
    title: 'Cutover with control',
    text: 'Rehearse go-live with finance and operations owners so risk stays visible and decisions stay fast.',
  },
  {
    title: 'Adoption after launch',
    text: 'Hypercare, training, and optimization keep the platform stable while teams deepen use quarter by quarter.',
  },
  {
    title: 'Support that lasts',
    text: 'Hand off with clear runbooks, backlog ownership, and a support model built for production—not a one-time project exit.',
  },
]

const CYCLE_POINT_COUNT = 6

export default function ServiceApproach({ service }) {
  const sectionRef = useRef(null)
  const approach = service?.approach

  useEffect(() => {
    const section = sectionRef.current
    if (!section || !approach) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.service-approach__eyebrow, .service-approach__title, .service-approach__text, .service-approach__actions',
      section,
    )
    const items = gsap.utils.toArray('.service-approach__item', section)
    const closing = section.querySelector('.service-approach__closing')
    const cycle = section.querySelector('.service-cycle')
    const cycleArt = section.querySelector('.service-cycle__art')
    const skew = section.querySelector('.service-skew')
    const skewItems = gsap.utils.toArray('.service-skew__item', section)
    const steps = section.querySelector('.service-infographic')
    const stepItems = gsap.utils.toArray('.service-infographic__card', section)
    const path = section.querySelector('.service-path')
    const pathItems = gsap.utils.toArray('.service-path__stop', section)
    const panels = section.querySelector('.service-panels')
    const panelItems = gsap.utils.toArray('.service-panels__item', section)
    const bands = section.querySelector('.service-flow')

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      if (closing) gsap.set(closing, { autoAlpha: 0, y: reduceMotion ? 0 : 22 })
      if (cycle) gsap.set(cycle, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      if (skew) gsap.set(skew, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      if (skewItems.length) gsap.set(skewItems, { autoAlpha: 0, x: reduceMotion ? 0 : -24 })
      if (steps) gsap.set(steps, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      if (stepItems.length) gsap.set(stepItems, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      if (path) gsap.set(path, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      if (pathItems.length) gsap.set(pathItems, { autoAlpha: 0, y: reduceMotion ? 0 : 20 })
      if (panels) gsap.set(panels, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      // Opacity only — spokes own transform for orbit rotation
      if (panelItems.length) gsap.set(panelItems, { autoAlpha: 0 })
      // Flow chart manages its own entrance animation
      if (bands) gsap.set(bands, { autoAlpha: 1 })

      const tl = gsap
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
        .to(
          items,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.7,
            stagger: reduceMotion ? 0 : 0.08,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.35',
        )

      if (closing) {
        tl.to(
          closing,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.7,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.2',
        )
      }

      if (cycle) {
        tl.to(
          cycle,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.8,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.25',
        )
      }

      if (cycleArt && !reduceMotion) {
        gsap.to(cycleArt, {
          rotation: 360,
          duration: 18,
          ease: 'none',
          repeat: -1,
          transformOrigin: '50% 50%',
        })
      }

      if (skew) {
        tl.to(
          skew,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.55,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.25',
        )
      }

      if (skewItems.length) {
        tl.to(
          skewItems,
          {
            autoAlpha: 1,
            x: 0,
            duration: reduceMotion ? 0.01 : 0.65,
            stagger: reduceMotion ? 0 : 0.12,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.3',
        )
      }

      if (steps) {
        tl.to(
          steps,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.55,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.25',
        )
      }

      if (stepItems.length) {
        tl.to(
          stepItems,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.65,
            stagger: reduceMotion ? 0 : 0.1,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.3',
        )
      }

      if (path) {
        tl.to(
          path,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.55,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.25',
        )
      }

      if (pathItems.length) {
        tl.to(
          pathItems,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.6,
            stagger: reduceMotion ? 0 : 0.1,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.25',
        )
      }

      if (panels) {
        tl.to(
          panels,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.55,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.25',
        )
      }

      if (panelItems.length) {
        tl.to(
          panelItems,
          {
            autoAlpha: 1,
            duration: reduceMotion ? 0.01 : 0.7,
            stagger: reduceMotion ? 0 : 0.12,
            ease: 'power2.out',
          },
          reduceMotion ? 0 : '-=0.28',
        )
      }

    }, section)

    return () => ctx.revert()
  }, [approach, service?.slug])

  if (!approach) return null

  const headingId = `service-approach-heading-${service.slug}`
  const next = approach.next
  const closingLines = Array.isArray(approach.closing) && approach.closing.length
    ? approach.closing
    : [
        'Making it easy for you and your customers',
        'through advancement',
      ]
  const deliveryLabel = approach.deliveryLabel || 'Integrated Delivery'
  const skewCycle = approach.cycle ?? null
  const deliverySteps = approach.steps ?? null
  const deliveryPath = approach.path ?? null
  const deliveryPanels = approach.panels ?? null
  const deliveryBands = approach.bands ?? null
  const usePanels = Array.isArray(deliveryPanels) && deliveryPanels.length > 0
  const useBands = !usePanels && Array.isArray(deliveryBands) && deliveryBands.length > 0
  const usePath =
    !usePanels && !useBands && Array.isArray(deliveryPath) && deliveryPath.length > 0
  const useSteps =
    !usePanels &&
    !useBands &&
    !usePath &&
    Array.isArray(deliverySteps) &&
    deliverySteps.length > 0
  const useSkew =
    !usePanels &&
    !useBands &&
    !usePath &&
    !useSteps &&
    Array.isArray(skewCycle) &&
    skewCycle.length > 0
  const skewPivot = useSkew ? 0.5 * Math.max(skewCycle.length - 1, 0) : 0
  // Wheel order: top, top-right, bottom-right, bottom-center, bottom-left, top-left
  // Bottom-center sits between the lower side points (same as the top center).
  const wheelSource = (
    Array.isArray(approach.items) && approach.items.length >= CYCLE_POINT_COUNT
      ? approach.items
      : DEFAULT_CYCLE_POINTS
  ).slice(0, CYCLE_POINT_COUNT)
  const wheelPoints =
    wheelSource.length === CYCLE_POINT_COUNT
      ? [
          wheelSource[0],
          wheelSource[1],
          wheelSource[2],
          wheelSource[5],
          wheelSource[3],
          wheelSource[4],
        ]
      : wheelSource

  return (
    <section
      ref={sectionRef}
      className="service-approach"
      id={`service-approach-${service.slug}`}
      aria-labelledby={headingId}
    >
      <div className="service-approach__inner">
        <aside className="service-approach__intro">
          <p className="service-approach__eyebrow">
            <span className="service-approach__eyebrow-line" aria-hidden="true" />
            {approach.eyebrow}
          </p>
          <h2 id={headingId} className="service-approach__title">
            {approach.title}
          </h2>
          <p className="service-approach__text">{approach.text}</p>
          <div className="service-approach__actions">
            <Link className="service-approach__btn" href="/contact">
              <span>{approach.ctaLabel}</span>
              <span className="service-approach__btn-icon" aria-hidden="true">
                <span className="service-approach__btn-arrow">→</span>
              </span>
            </Link>
          </div>
        </aside>

        <ul className="service-approach__list" aria-label={`${service.title} approach`}>
          {approach.items.map((item) => (
            <li key={item.title} className="service-approach__item">
              <h3 className="service-approach__item-title">{item.title}</h3>
              <p className="service-approach__item-text">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>

      <p className="service-approach__closing">
        {closingLines.map((line) => (
          <span key={line} className="service-approach__closing-line">
            {line}
          </span>
        ))}
      </p>

      {usePanels ? (
        <div className="service-panels" aria-label={deliveryLabel}>
          <div className="service-panels__orbit">
            <div className="service-panels__hub">
              <div className="service-panels__hub-inner">
                {deliveryLabel.split(' ').map((word) => (
                  <span key={word}>{word}</span>
                ))}
              </div>
            </div>
            {deliveryPanels.map((item, index) => {
              const count = deliveryPanels.length
              // Full orbit: evenly spaced around the hub (includes bottom circles)
              const deg = count > 0 ? index * (360 / count) : 0
              return (
                <article
                  key={item.title}
                  className={`service-panels__spoke service-panels__item service-panels__spoke--${index + 1}`}
                  style={{ transform: `rotate(${deg}deg)` }}
                >
                  <div className="service-panels__pointer" aria-hidden="true">
                    <div className="service-panels__arrow" />
                    <div className="service-panels__dot" />
                  </div>
                  <div
                    className="service-panels__bubble"
                    style={{ transform: `rotate(${-deg}deg)` }}
                  >
                    <div className="service-panels__bubble-inner">
                      <h3 className="service-panels__title">{item.title}</h3>
                    </div>
                    <div className="service-panels__copy">
                      <p className="service-panels__heading">{item.title}</p>
                      <p className="service-panels__text">{item.text}</p>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      ) : useBands ? (
        <ServiceFlowChart steps={deliveryBands} label={deliveryLabel} />
      ) : usePath ? (
        <div className="service-path" aria-label={`${deliveryLabel} path`}>
          <div className="service-path__wrapper">
            {deliveryPath.map((item, index) => (
              <article key={item.title} className="service-path__square service-path__stop">
                <div className="service-path__circle" aria-hidden="true">
                  <p>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                  </p>
                </div>
                {index < deliveryPath.length - 1 ? (
                  <div className="service-path__triangle" aria-hidden="true" />
                ) : null}
                <div className="service-path__copy">
                  <h3 className="service-path__title">{item.title}</h3>
                  <p className="service-path__text">{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : useSteps ? (
        <div className="service-infographic" aria-label={deliveryLabel}>
          <ul className="service-infographic__list">
            {deliverySteps.map((item, index) => (
              <li
                key={item.title}
                className={`service-infographic__card service-infographic__card--${index + 1}`}
              >
                <div className="service-infographic__art" aria-hidden="true">
                  <span className="service-infographic__blob service-infographic__blob--a" />
                  <span className="service-infographic__blob service-infographic__blob--b" />
                  <span className="service-infographic__blob service-infographic__blob--c" />
                  <span className="service-infographic__blob service-infographic__blob--d" />
                </div>
                <div className="service-infographic__number">{index + 1}</div>
                <div className="service-infographic__content">
                  <h3 className="service-infographic__title">{item.title}</h3>
                  <p className="service-infographic__text">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : useSkew ? (
        <div
          className="service-skew"
          aria-label={deliveryLabel}
          style={{ '--p': skewPivot }}
        >
          {skewCycle.map((item, i) => (
            <article
              key={item.title}
              className="service-skew__item"
              style={{
                '--i': i,
                '--j': i % 2,
                '--slist': item.slist.join(', '),
              }}
            >
              <div className="service-skew__copy">
                <h3 className="service-skew__title">{item.title}</h3>
                <p className="service-skew__text">{item.text}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="service-cycle" aria-label={`${deliveryLabel} cycle`}>
          <div className="service-cycle__wheel">
            <svg
              className="service-cycle__art"
              viewBox="0 0 200 200"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient id="cycle-arc-a" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#14b8be" />
                  <stop offset="55%" stopColor="#0a8a8f" />
                  <stop offset="100%" stopColor="#0a8a8f" stopOpacity="0.15" />
                </linearGradient>
                <linearGradient id="cycle-arc-b" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#A1CE53" />
                  <stop offset="55%" stopColor="#43B992" />
                  <stop offset="100%" stopColor="#43B992" stopOpacity="0.15" />
                </linearGradient>
                <linearGradient id="cycle-arc-c" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0a8a8f" />
                  <stop offset="55%" stopColor="#003a3e" />
                  <stop offset="100%" stopColor="#003a3e" stopOpacity="0.15" />
                </linearGradient>
              </defs>
              <circle className="service-cycle__hub" cx="100" cy="100" r="58" />
              <circle className="service-cycle__track" cx="100" cy="100" r="78" />
              <g className="service-cycle__arcs">
                <g transform="rotate(-18 100 100)">
                  <circle
                    className="service-cycle__arc"
                    cx="100"
                    cy="100"
                    r="78"
                    stroke="url(#cycle-arc-a)"
                    strokeDasharray="145 345"
                  />
                  <circle className="service-cycle__dot" cx="178" cy="100" r="5.5" />
                </g>
                <g transform="rotate(102 100 100)">
                  <circle
                    className="service-cycle__arc"
                    cx="100"
                    cy="100"
                    r="78"
                    stroke="url(#cycle-arc-b)"
                    strokeDasharray="145 345"
                  />
                  <circle className="service-cycle__dot" cx="178" cy="100" r="5.5" />
                </g>
                <g transform="rotate(222 100 100)">
                  <circle
                    className="service-cycle__arc"
                    cx="100"
                    cy="100"
                    r="78"
                    stroke="url(#cycle-arc-c)"
                    strokeDasharray="145 345"
                  />
                  <circle className="service-cycle__dot" cx="178" cy="100" r="5.5" />
                </g>
              </g>
            </svg>
            <p className="service-cycle__center-label">
              {deliveryLabel.split(' ').map((word) => (
                <span key={word}>{word}</span>
              ))}
            </p>
          </div>

          {wheelPoints.map((point, index) => (
            <article
              key={point.title}
              className={`service-cycle__point service-cycle__point--${index + 1}`}
            >
              <h3 className="service-cycle__point-title">{point.title}</h3>
              <p className="service-cycle__point-text">{point.text}</p>
            </article>
          ))}
        </div>
      )}

      {next ? (
        <div className="service-approach__more">
          <div className="service-approach__more-copy">
            <p className="service-approach__more-eyebrow">
              <span className="service-approach__eyebrow-line" aria-hidden="true" />
              {next.eyebrow}
            </p>
            <h3 className="service-approach__more-title">{next.title}</h3>
          </div>
          <div className="service-approach__more-body">
            {next.paragraphs.map((line) => (
              <p key={line} className="service-approach__more-text">
                {line}
              </p>
            ))}
          </div>
        </div>
      ) : null}

      <div className="service-approach__help">
        <h3 className="service-approach__help-title">How can we help you?</h3>
        <p className="service-approach__help-text">
          Are you ready to push boundaries and explore new frontiers of innovation?
        </p>
        <Link className="service-approach__btn service-approach__btn--help" href="/contact">
          <span>Let&apos;s work Together</span>
          <span className="service-approach__btn-icon" aria-hidden="true">
            <span className="service-approach__btn-arrow">→</span>
          </span>
        </Link>
      </div>
    </section>
  )
}
