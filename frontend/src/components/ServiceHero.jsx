'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import { resolveMediaUrl } from '../lib/mediaUrl'
import '../styles/ServiceHero.css'

export default function ServiceHero({ service }) {
  const sectionRef = useRef(null)
  const {
    slug,
    eyebrow,
    titleInk,
    titleAccent,
    text,
    ctaLabel,
    signals,
    heroImage,
    panelImage,
  } = service
  const heroSrc = resolveMediaUrl(heroImage?.src || panelImage || '')
  const heroAlt = heroImage?.alt || `${service.title} visual`

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.service-hero__eyebrow, .service-hero__title, .service-hero__text, .service-hero__actions',
      section,
    )
    const mediaBits = gsap.utils.toArray(
      '.service-hero__shot, .service-hero__signals',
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
  }, [slug])

  const headingId = `service-hero-heading-${slug}`

  return (
    <section
      ref={sectionRef}
      className="service-hero"
      id={`service-hero-${slug}`}
      aria-labelledby={headingId}
    >
      <ParticlesBackground id={`service-hero-particles-${slug}`} />

      <div className="service-hero__inner">
        <div className="service-hero__copy">
          <p className="service-hero__eyebrow">
            <span className="service-hero__eyebrow-line" aria-hidden="true" />
            {eyebrow}
          </p>

          <h1 id={headingId} className="service-hero__title">
            <span className="service-hero__title-ink">{titleInk}</span>
            <span className="service-hero__title-accent">{titleAccent}</span>
          </h1>

          <p className="service-hero__text">{text}</p>

          <div className="service-hero__actions">
            <Link className="service-hero__btn" href="/contact">
              <span>{ctaLabel}</span>
              <span className="service-hero__btn-icon" aria-hidden="true">
                <span className="service-hero__btn-arrow">→</span>
              </span>
            </Link>
          </div>
        </div>

        <div className="service-hero__media" aria-label={`${service.title} visual`}>
          <div className="service-hero__stage">
            <span className="service-hero__glow" aria-hidden="true" />
            <figure className="service-hero__shot">
              <span className="service-hero__shot-border" aria-hidden="true" />
              <div className="service-hero__shot-frame">
                {heroSrc ? (
                  <img
                    className="service-hero__image"
                    src={heroSrc}
                    alt={heroAlt}
                  />
                ) : null}
              </div>
            </figure>
          </div>

          <ul className="service-hero__signals" aria-label={`${service.title} focus areas`}>
            {signals.map((signal) => (
              <li key={signal.label} className="service-hero__signal">
                <span className="service-hero__signal-label">{signal.label}</span>
                <span className="service-hero__signal-detail">{signal.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
