'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectWorkHeroSection } from '../store/slices/work/workHeroSlice'
import '../styles/WorkHero.css'

const SHOT_CLASS = {
  lead: 'work-hero__shot--lead',
  top: 'work-hero__shot--top',
  bot: 'work-hero__shot--bot',
}

export default function WorkHero() {
  const section = useAppSelector(selectWorkHeroSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.work-hero__eyebrow, .work-hero__title, .work-hero__text, .work-hero__actions',
      root,
    )
    const mediaBits = gsap.utils.toArray(
      '.work-hero__shot, .work-hero__signals',
      root,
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
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const shots = section.shots || []
  const signals = section.signals || []
  const cta = section.cta || {}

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
            {section.eyebrow}
          </p>

          <h1 id="work-hero-heading" className="work-hero__title">
            <span className="work-hero__title-ink">{section.titleInk}</span>
            <span className="work-hero__title-accent">{section.titleAccent}</span>
          </h1>

          <p className="work-hero__text">{section.text}</p>

          {cta.href && cta.label ? (
            <div className="work-hero__actions">
              <Link className="work-hero__btn" href={cta.href}>
                <span>{cta.label}</span>
                <span className="work-hero__btn-icon" aria-hidden="true">
                  <span className="work-hero__btn-arrow">→</span>
                </span>
              </Link>
            </div>
          ) : null}
        </div>

        <div className="work-hero__media" aria-label="Work and case study visuals">
          <div className="work-hero__stage">
            <span className="work-hero__glow" aria-hidden="true" />
            <span className="work-hero__rail" aria-hidden="true" />

            <div className="work-hero__bento">
              {shots.map((shot, index) => (
                <figure
                  key={shot.id || shot.src || index}
                  className={`work-hero__shot ${
                    SHOT_CLASS[shot.variant] || SHOT_CLASS.lead
                  }`}
                >
                  <span className="work-hero__shot-border" aria-hidden="true" />
                  <div className="work-hero__shot-frame">
                    <img
                      className="work-hero__image"
                      src={resolveMediaUrl(shot.src)}
                      alt={shot.alt || ''}
                    />
                  </div>
                </figure>
              ))}
            </div>
          </div>

          <ul className="work-hero__signals" aria-label="Work focus areas">
            {signals.map((signal) => (
              <li key={signal.id || signal.label} className="work-hero__signal">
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
