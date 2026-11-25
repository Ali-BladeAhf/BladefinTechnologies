'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import ParticlesBackground from './ParticlesBackground'
import '../styles/IndustriesHero.css'

const manufacturingImage =
  'https://cdn.pixabay.com/photo/2015/06/24/15/45/hands-820272_1280.jpg'
const distributionImage =
  'https://cdn.pixabay.com/photo/2018/03/10/12/00/teamwork-3213924_1280.jpg'
const financeImage =
  'https://cdn.pixabay.com/photo/2016/06/03/13/57/digital-marketing-1433427_1280.jpg'

const industryShots = [
  {
    className: 'industries-hero__shot--one',
    src: manufacturingImage,
    alt: 'Hands using a touchscreen tablet at a desk with a laptop',
  },
  {
    className: 'industries-hero__shot--two',
    src: distributionImage,
    alt: 'Business team showing unity with a fist bump over an office desk',
  },
  {
    className: 'industries-hero__shot--three',
    src: financeImage,
    alt: 'Tablet with analytics dashboard on a desk in a modern workspace',
  },
]

const focusAreas = [
  { label: 'Manufacturing', detail: 'Ops & ERP' },
  { label: 'Distribution', detail: 'Supply chain' },
  { label: 'Financial', detail: 'Secure CRM' },
]

export default function IndustriesHero() {
  const sectionRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const copyBits = gsap.utils.toArray(
      '.industries-hero__eyebrow, .industries-hero__title, .industries-hero__text, .industries-hero__actions',
      section,
    )
    const mediaBits = gsap.utils.toArray(
      '.industries-hero__shot, .industries-hero__focus',
      section,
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
    }, section)

    return () => ctx.revert()
  }, [])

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
            Industries
          </p>

          <h1 id="industries-hero-heading" className="industries-hero__title">
            <span className="industries-hero__title-ink">Industries</span>
            <span className="industries-hero__title-accent">We Serve</span>
          </h1>

          <p className="industries-hero__text">
            Bladefin Technologies partners with manufacturing, distribution,
            financial services, and professional services organizations that need
            Dynamics 365, Salesforce, cloud, and AI delivered with enterprise
            seriousness.
          </p>

          <div className="industries-hero__actions">
            <Link className="industries-hero__btn" href="/contact">
              <span>Talk With Our Team</span>
              <span className="industries-hero__btn-icon" aria-hidden="true">
                <span className="industries-hero__btn-arrow">→</span>
              </span>
            </Link>
          </div>
        </div>

        <div className="industries-hero__media" aria-label="Industry focus areas">
          <div className="industries-hero__stage">
            <span className="industries-hero__glow" aria-hidden="true" />
            <span className="industries-hero__rail" aria-hidden="true" />

            <div className="industries-hero__stack">
              {industryShots.map((shot) => (
                <figure
                  key={shot.className}
                  className={`industries-hero__shot ${shot.className}`}
                >
                  <span className="industries-hero__shot-border" aria-hidden="true" />
                  <div className="industries-hero__shot-frame">
                    <img
                      className="industries-hero__image"
                      src={shot.src}
                      alt={shot.alt}
                    />
                  </div>
                </figure>
              ))}
            </div>
          </div>

          <ul className="industries-hero__focus" aria-label="Industry focus areas">
            {focusAreas.map((area) => (
              <li key={area.label} className="industries-hero__focus-item">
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
