'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/ContactHero.css'

const signals = [
  {
    label: 'Reach us',
    detail: 'Real people reply',
  },
  {
    label: 'Scoped fast',
    detail: 'Clear next steps',
  },
  {
    label: 'Talk shop',
    detail: 'No hard sell',
  },
]

export default function ContactHero() {
  const location = useAppSelector(selectContentData('location')) || {}
  const LOCATION_DELIVERY = location.delivery || ''
  const sectionRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.contact-hero__eyebrow, .contact-hero__title, .contact-hero__text',
      section,
    )
    const mediaBits = gsap.utils.toArray(
      '.contact-hero__shot, .contact-hero__meta',
      section,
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
    }, section)

    return () => ctx.revert()
  }, [])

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
            Contact
          </p>

          <h1 id="contact-hero-heading" className="contact-hero__title">
            <span className="contact-hero__title-ink">Book a</span>
            <span className="contact-hero__title-accent">Consultation</span>
          </h1>

          <p className="contact-hero__text">
            Tell us about your Dynamics 365, Salesforce, cloud, Copilot, or AI
            priorities. {LOCATION_DELIVERY} We will respond promptly.
          </p>
        </div>

        <aside className="contact-hero__aside" aria-label="Consultation signals">
          <div className="contact-hero__stage">
            <span className="contact-hero__glow" aria-hidden="true" />
            <span className="contact-hero__rail" aria-hidden="true" />
            <figure className="contact-hero__shot contact-hero__shot--primary">
              <span className="contact-hero__shot-border" aria-hidden="true" />
              <div className="contact-hero__shot-frame">
                <img
                  className="contact-hero__image"
                  src="https://cdn.pixabay.com/photo/2016/06/25/12/52/laptop-1478822_1280.jpg"
                  alt="Desk workspace with laptop, notebook, and coffee"
                />
              </div>
            </figure>
            <figure className="contact-hero__shot contact-hero__shot--secondary">
              <span className="contact-hero__shot-border" aria-hidden="true" />
              <div className="contact-hero__shot-frame">
                <img
                  className="contact-hero__image"
                  src="https://cdn.pixabay.com/photo/2019/07/14/16/29/pen-4337524_1280.jpg"
                  alt="Minimal workspace with notebook and pen"
                />
              </div>
            </figure>
          </div>

          <div className="contact-hero__meta">
            <div className="contact-hero__signals">
              {signals.map((signal) => (
                <article key={signal.label} className="contact-hero__signal">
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
