'use client'

import ParticlesBackground from './ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/AboutHero.css'

const primaryImage =
  'https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?auto=format&fit=crop&w=1200&q=80'
const secondaryImage =
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80'

const facts = [
  { label: 'Purpose', detail: 'Built to last' },
  { label: 'Craft', detail: 'Done with care' },
  { label: 'Trust', detail: 'Earned in production' },
]

export default function AboutHero() {
  const location = useAppSelector(selectContentData('location')) || {}
  const LOCATION_DELIVERY = location.delivery || ''
  return (
    <section className="about-hero" id="about-hero" aria-labelledby="about-hero-heading">
      <ParticlesBackground id="about-hero-particles" />

      <div className="about-hero__inner">
        <div className="about-hero__copy">
          <p className="about-hero__eyebrow">
            <span className="about-hero__eyebrow-line" aria-hidden="true" />
            About Bladefin
          </p>

          <h1 id="about-hero-heading" className="about-hero__title">
            <span className="about-hero__title-ink">Built to Last,</span>
            <span className="about-hero__title-accent">Not Just to Ship</span>
          </h1>

          <p className="about-hero__text">
            Bladefin Technologies is a consulting and implementation partner for
            Microsoft Dynamics 365, Salesforce, Cloud, Copilot, and AI.{' '}
            {LOCATION_DELIVERY}
          </p>

          <div className="about-hero__actions">
            <a className="about-hero__btn about-hero__btn--primary" href="/#services">
              <span>View Our Work</span>
              <span className="about-hero__btn-icon" aria-hidden="true">
                <span className="about-hero__btn-arrow">→</span>
              </span>
            </a>
          </div>
        </div>

        <div className="about-hero__media">
          <div className="about-hero__visual" aria-hidden="true">
            <span className="about-hero__glow" />
            <span className="about-hero__rail" />
          </div>

          <figure className="about-hero__shot about-hero__shot--primary">
            <span className="about-hero__shot-border" aria-hidden="true" />
            <div className="about-hero__shot-frame">
              <img
                className="about-hero__image"
                src={primaryImage}
                alt="Enterprise consulting team collaborating in a modern workspace"
              />
            </div>
          </figure>

          <figure className="about-hero__shot about-hero__shot--secondary">
            <span className="about-hero__shot-border" aria-hidden="true" />
            <div className="about-hero__shot-frame">
              <img
                className="about-hero__image"
                src={secondaryImage}
                alt="Cross-functional delivery team working together"
              />
            </div>
          </figure>

          <ul className="about-hero__facts" aria-label="How we work">
            {facts.map(({ label, detail }) => (
              <li key={label} className="about-hero__fact">
                <span className="about-hero__fact-label">{label}</span>
                <span className="about-hero__fact-detail">{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
