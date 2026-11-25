'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import { resolveCopy } from '../lib/homeContent'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import { selectContactHeroSection } from '../store/slices/contact/contactHeroSlice'
import { selectContactDetailsSection } from '../store/slices/contact/contactDetailsSlice'
import '../styles/ContactHero.css'

export default function ContactHero() {
  const section = useAppSelector(selectContactHeroSection)
  const details = useAppSelector(selectContactDetailsSection)
  const location = useAppSelector(selectContentData('location')) || {}
  const delivery = details?.delivery || location.delivery || ''
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.contact-hero__eyebrow, .contact-hero__title, .contact-hero__text',
      root,
    )
    const mediaBits = gsap.utils.toArray(
      '.contact-hero__shot, .contact-hero__meta',
      root,
    )

    const ctx = gsap.context(() => {
      gsap.set(copyBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(mediaBits, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })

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
            duration: reduceMotion ? 0.01 : 0.7,
            stagger: reduceMotion ? 0 : 0.09,
          },
          reduceMotion ? 0 : '-=0.3',
        )
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const shots = section.shots || []
  const primary = shots.find((s) => s.variant === 'primary') || shots[0]
  const secondary = shots.find((s) => s.variant === 'secondary') || shots[1]
  const signals = section.signals || []
  const text = resolveCopy(section.text, { LOCATION_DELIVERY: delivery })

  return (
    <section
      ref={sectionRef}
      className="contact-hero"
      id="contact-hero"
      aria-labelledby="contact-hero-heading"
    >
      <ParticlesBackground id="contact-hero-particles" />

      <div className="contact-hero__inner">
        <div className="contact-hero__copy">
          <p className="contact-hero__eyebrow">
            <span className="contact-hero__eyebrow-line" aria-hidden="true" />
            {section.eyebrow}
          </p>

          <h1 id="contact-hero-heading" className="contact-hero__title">
            <span className="contact-hero__title-ink">{section.titleInk}</span>
            <span className="contact-hero__title-accent">{section.titleAccent}</span>
          </h1>

          <p className="contact-hero__text">{text}</p>
        </div>

        <aside className="contact-hero__aside" aria-label="Consultation signals">
          <div className="contact-hero__stage">
            <span className="contact-hero__glow" aria-hidden="true" />
            <span className="contact-hero__rail" aria-hidden="true" />
            {primary ? (
              <figure className="contact-hero__shot contact-hero__shot--primary">
                <span className="contact-hero__shot-border" aria-hidden="true" />
                <div className="contact-hero__shot-frame">
                  <img
                    className="contact-hero__image"
                    src={resolveMediaUrl(primary.src)}
                    alt={primary.alt || ''}
                  />
                </div>
              </figure>
            ) : null}
            {secondary ? (
              <figure className="contact-hero__shot contact-hero__shot--secondary">
                <span className="contact-hero__shot-border" aria-hidden="true" />
                <div className="contact-hero__shot-frame">
                  <img
                    className="contact-hero__image"
                    src={resolveMediaUrl(secondary.src)}
                    alt={secondary.alt || ''}
                  />
                </div>
              </figure>
            ) : null}
          </div>

          <div className="contact-hero__meta">
            <div className="contact-hero__signals">
              {signals.map((signal) => (
                <article key={signal.id || signal.label} className="contact-hero__signal">
                  <span className="contact-hero__signal-label">{signal.label}</span>
                  <span className="contact-hero__signal-detail">{signal.detail}</span>
                </article>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}
