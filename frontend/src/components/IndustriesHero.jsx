'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectIndustriesHeroSection } from '../store/slices/industries/industriesHeroSlice'
import '../styles/IndustriesHero.css'

const SHOT_CLASS = {
  one: 'industries-hero__shot--one',
  two: 'industries-hero__shot--two',
  three: 'industries-hero__shot--three',
}

export default function IndustriesHero() {
  const section = useAppSelector(selectIndustriesHeroSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.industries-hero__eyebrow, .industries-hero__title, .industries-hero__text, .industries-hero__actions',
      root,
    )
    const mediaBits = gsap.utils.toArray(
      '.industries-hero__shot, .industries-hero__focus',
      root,
    )

    const ctx = gsap.context(() => {
      gsap.set(copyBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(mediaBits, { autoAlpha: 0, y: reduceMotion ? 0 : 20 })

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
            stagger: reduceMotion ? 0 : 0.08,
            clearProps: 'transform',
          },
          reduceMotion ? 0 : '-=0.28',
        )
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const shots = section.shots || []
  const focusAreas = section.focusAreas || []
  const cta = section.cta || {}

  return (
    <section
      ref={sectionRef}
      className="industries-hero"
      id="industries-hero"
      aria-labelledby="industries-hero-heading"
    >
      <ParticlesBackground id="industries-hero-particles" />

      <div className="industries-hero__inner">
        <div className="industries-hero__copy">
          <p className="industries-hero__eyebrow">
            <span className="industries-hero__eyebrow-line" aria-hidden="true" />
            {section.eyebrow}
          </p>

          <h1 id="industries-hero-heading" className="industries-hero__title">
            <span className="industries-hero__title-ink">{section.titleInk}</span>
            <span className="industries-hero__title-accent">{section.titleAccent}</span>
          </h1>

          <p className="industries-hero__text">{section.text}</p>

          {cta.href && cta.label ? (
            <div className="industries-hero__actions">
              <Link className="industries-hero__btn" href={cta.href}>
                <span>{cta.label}</span>
                <span className="industries-hero__btn-icon" aria-hidden="true">
                  <span className="industries-hero__btn-arrow">→</span>
                </span>
              </Link>
            </div>
          ) : null}
        </div>

        <div className="industries-hero__media" aria-label="Industry focus areas">
          <div className="industries-hero__stage">
            <span className="industries-hero__glow" aria-hidden="true" />
            <span className="industries-hero__rail" aria-hidden="true" />

            <div className="industries-hero__stack">
              {shots.map((shot, index) => (
                <figure
                  key={shot.id || shot.src || index}
                  className={`industries-hero__shot ${
                    SHOT_CLASS[shot.variant] || SHOT_CLASS.one
                  }`}
                >
                  <span className="industries-hero__shot-border" aria-hidden="true" />
                  <div className="industries-hero__shot-frame">
                    <img
                      className="industries-hero__image"
                      src={resolveMediaUrl(shot.src)}
                      alt={shot.alt || ''}
                    />
                  </div>
                </figure>
              ))}
            </div>
          </div>

          <ul className="industries-hero__focus" aria-label="Industry focus areas">
            {focusAreas.map((area) => (
              <li key={area.id || area.label} className="industries-hero__focus-item">
                <span className="industries-hero__focus-label">{area.label}</span>
                <span className="industries-hero__focus-detail">{area.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
