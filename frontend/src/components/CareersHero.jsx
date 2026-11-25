'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import '../styles/CareersHero.css'

const careerShots = [
  {
    className: 'careers-hero__shot--one',
    src: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
    alt: 'Consultants collaborating around a shared project plan',
  },
  {
    className: 'careers-hero__shot--two',
    src: 'https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?auto=format&fit=crop&w=900&q=80',
    alt: 'Delivery leads reviewing platform work in a bright studio',
  },
  {
    className: 'careers-hero__shot--three',
    src: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1000&q=80',
    alt: 'Team mentoring session during an implementation sprint',
  },
]

const signals = [
  { label: 'Advisory', detail: 'Through delivery' },
  { label: 'Platforms', detail: 'D365 & Salesforce' },
  { label: 'Ownership', detail: 'End to end' },
]

export default function CareersHero() {
  const sectionRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.careers-hero__eyebrow, .careers-hero__title, .careers-hero__text, .careers-hero__actions',
      section,
    )
    const mediaBits = gsap.utils.toArray(
      '.careers-hero__shot, .careers-hero__signals',
      section,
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
    }, section)

    return () => ctx.revert()
  }, [])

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
            Careers
          </p>

          <h1 id="careers-hero-heading" className="careers-hero__title">
            <span className="careers-hero__title-ink">Careers at</span>
            <span className="careers-hero__title-accent">Bladefin</span>
          </h1>

          <p className="careers-hero__text">
            Join a consulting and implementation team building durable platforms on
            Dynamics 365, Salesforce, cloud, and AI, with ownership that spans advisory
            through delivery.
          </p>

          <div className="careers-hero__actions">
            <Link className="careers-hero__btn" href="/contact">
              <span>Explore Jobs</span>
              <span className="careers-hero__btn-icon" aria-hidden="true">
                <span className="careers-hero__btn-arrow">→</span>
              </span>
            </Link>
          </div>
        </div>

        <div className="careers-hero__media" aria-label="Careers and team culture visuals">
          <div className="careers-hero__stage">
            <span className="careers-hero__glow" aria-hidden="true" />
            <span className="careers-hero__rail" aria-hidden="true" />

            {careerShots.map((shot) => (
              <figure
                key={shot.className}
                className={`careers-hero__shot ${shot.className}`}
              >
                <span className="careers-hero__shot-border" aria-hidden="true" />
                <div className="careers-hero__shot-frame">
                  <img
                    className="careers-hero__image"
                    src={shot.src}
                    alt={shot.alt}
                  />
                </div>
              </figure>
            ))}
          </div>

          <ul className="careers-hero__signals" aria-label="Career focus areas">
            {signals.map((signal) => (
              <li key={signal.label} className="careers-hero__signal">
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
