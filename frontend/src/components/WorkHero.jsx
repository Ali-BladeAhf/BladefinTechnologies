'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import heroDev from '../assets/images/work/hero-dev.jpg'
import { assetSrc } from '../lib/asset'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/WorkHero.css'

const workShots = [
  {
    className: 'work-hero__shot--lead',
    src: assetSrc(heroDev),
    alt: 'Developer coding with headphones in a collaborative workspace',
  },
  {
    className: 'work-hero__shot--left',
    src: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80',
    alt: 'Workshop team mapping outcomes on sticky notes',
  },
  {
    className: 'work-hero__shot--right',
    src: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=900&q=80',
    alt: 'Professionals reviewing delivery progress around a laptop',
  },
]

const signals = [
  { label: 'Dynamics 365', detail: 'ERP outcomes' },
  { label: 'Salesforce', detail: 'CRM programs' },
  { label: 'Cloud & AI', detail: 'Modern delivery' },
]

export default function WorkHero() {
  const sectionRef = useRef(null)
  const work = useAppSelector(selectContentData('work')) || {}
  const workHero = work.hero || {}

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.work-hero__eyebrow, .work-hero__title, .work-hero__text, .work-hero__actions',
      section,
    )
    const mediaBits = gsap.utils.toArray(
      '.work-hero__shot, .work-hero__signals',
      section,
    )

    const ctx = gsap.context(() => {
      gsap.set(copyBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(mediaBits, { autoAlpha: 0, y: reduceMotion ? 0 : 22 })

      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .to(copyBits, {
          autoAlpha: 1,
          y: 0,
          duration: reduceMotion ? 0.01 : 0.7,
          stagger: reduceMotion ? 0 : 0.1,
        })
        .to(
          mediaBits,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.75,
            stagger: reduceMotion ? 0 : 0.1,
            clearProps: 'transform',
          },
          reduceMotion ? 0 : '-=0.28',
        )
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="work-hero"
      id="work-hero"
      aria-labelledby="work-hero-heading"
    >
      <ParticlesBackground id="work-hero-particles" />

      <div className="work-hero__inner">
        <div className="work-hero__copy">
          <p className="work-hero__eyebrow">
            <span className="work-hero__eyebrow-line" aria-hidden="true" />
            {workHero.eyebrow}
          </p>

          <h1 id="work-hero-heading" className="work-hero__title">
            <span className="work-hero__title-ink">{workHero.titleInk}</span>
            <span className="work-hero__title-accent">{workHero.titleAccent}</span>
          </h1>

          <p className="work-hero__text">{workHero.text}</p>

          <div className="work-hero__actions">
            <Link className="work-hero__btn" href="/contact">
              <span>{workHero.ctaLabel}</span>
              <span className="work-hero__btn-icon" aria-hidden="true">
                <span className="work-hero__btn-arrow">→</span>
              </span>
            </Link>
          </div>
        </div>

        <div className="work-hero__media" aria-label="Work and case study visuals">
          <div className="work-hero__stage">
            <span className="work-hero__glow" aria-hidden="true" />

            {workShots.map((shot) => (
              <figure
                key={shot.className}
                className={`work-hero__shot ${shot.className}`}
              >
                <span className="work-hero__shot-border" aria-hidden="true" />
                <div className="work-hero__shot-frame">
                  <img
                    className="work-hero__image"
                    src={shot.src}
                    alt={shot.alt}
                  />
                </div>
              </figure>
            ))}
          </div>

          <ul className="work-hero__signals" aria-label="Work focus areas">
            {signals.map((signal) => (
              <li key={signal.label} className="work-hero__signal">
                <span className="work-hero__signal-label">{signal.label}</span>
                <span className="work-hero__signal-detail">{signal.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
