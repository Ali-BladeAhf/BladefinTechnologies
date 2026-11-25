'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectCareersHeroSection } from '../store/slices/careers/careersHeroSlice'
import '../styles/CareersHero.css'

const SHOT_CLASS = {
  one: 'careers-hero__shot--one',
  two: 'careers-hero__shot--two',
  three: 'careers-hero__shot--three',
}

export default function CareersHero() {
  const section = useAppSelector(selectCareersHeroSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.careers-hero__eyebrow, .careers-hero__title, .careers-hero__text, .careers-hero__actions',
      root,
    )
    const mediaBits = gsap.utils.toArray(
      '.careers-hero__shot, .careers-hero__signals',
      root,
    )

    const ctx = gsap.context(() => {
      gsap.set(copyBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(mediaBits, { autoAlpha: 0, y: reduceMotion ? 0 : 26 })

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
            stagger: reduceMotion ? 0 : 0.11,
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
  const href = cta.href || '#open-roles'
  const isHash = href.startsWith('#')

  return (
    <section
      ref={sectionRef}
      className="careers-hero"
      id="careers-hero"
      aria-labelledby="careers-hero-heading"
    >
      <ParticlesBackground id="careers-hero-particles" />

      <div className="careers-hero__inner">
        <div className="careers-hero__copy">
          <p className="careers-hero__eyebrow">
            <span className="careers-hero__eyebrow-line" aria-hidden="true" />
            {section.eyebrow}
          </p>

          <h1 id="careers-hero-heading" className="careers-hero__title">
            <span className="careers-hero__title-ink">{section.titleInk}</span>
            <span className="careers-hero__title-accent">{section.titleAccent}</span>
          </h1>

          <p className="careers-hero__text">{section.text}</p>

          <div className="careers-hero__actions">
            {isHash ? (
              <a className="careers-hero__btn" href={href}>
                <span>{cta.label || 'Explore Jobs'}</span>
                <span className="careers-hero__btn-icon" aria-hidden="true">
                  <span className="careers-hero__btn-arrow">→</span>
                </span>
              </a>
            ) : (
              <Link className="careers-hero__btn" href={href}>
                <span>{cta.label || 'Explore Jobs'}</span>
                <span className="careers-hero__btn-icon" aria-hidden="true">
                  <span className="careers-hero__btn-arrow">→</span>
                </span>
              </Link>
            )}
          </div>
        </div>

        <div className="careers-hero__media" aria-label="Careers and team culture visuals">
          <div className="careers-hero__stage">
            <span className="careers-hero__glow" aria-hidden="true" />
            <span className="careers-hero__rail" aria-hidden="true" />

            {shots.map((shot, index) => {
              const variant = shot.variant || ['one', 'two', 'three'][index]
              const className = SHOT_CLASS[variant] || SHOT_CLASS.one
              return (
                <figure
                  key={shot.id || index}
                  className={`careers-hero__shot ${className}`}
                >
                  <span className="careers-hero__shot-border" aria-hidden="true" />
                  <div className="careers-hero__shot-frame">
                    <img
                      className="careers-hero__image"
                      src={resolveMediaUrl(shot.src)}
                      alt={shot.alt || ''}
                    />
                  </div>
                </figure>
              )
            })}
          </div>

          <ul className="careers-hero__signals" aria-label="Career focus areas">
            {signals.map((signal) => (
              <li key={signal.id || signal.label} className="careers-hero__signal">
                <span className="careers-hero__signal-label">{signal.label}</span>
                <span className="careers-hero__signal-detail">{signal.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
