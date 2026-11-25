'use client'

import ParticlesBackground from './ParticlesBackground'
import { resolveCopy } from '../lib/homeContent'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import { selectAboutHeroSection } from '../store/slices/about/aboutHeroSlice'
import '../styles/AboutHero.css'

export default function AboutHero() {
  const location = useAppSelector(selectContentData('location')) || {}
  const section = useAppSelector(selectAboutHeroSection)
  if (!section) return null

  const vars = { LOCATION_DELIVERY: location.delivery || '' }
  const facts = section.facts || []
  const primaryImage = section.primaryImage || {}
  const secondaryImage = section.secondaryImage || {}
  const cta = section.cta || {}

  return (
    <section className="about-hero" id="about-hero" aria-labelledby="about-hero-heading">
      <ParticlesBackground id="about-hero-particles" />

      <div className="about-hero__inner">
        <div className="about-hero__copy">
          <p className="about-hero__eyebrow">
            <span className="about-hero__eyebrow-line" aria-hidden="true" />
            {section.eyebrow}
          </p>

          <h1 id="about-hero-heading" className="about-hero__title">
            <span className="about-hero__title-ink">{section.titleInk}</span>
            <span className="about-hero__title-accent">{section.titleAccent}</span>
          </h1>

          <p className="about-hero__text">{resolveCopy(section.text, vars)}</p>

          {cta.href && cta.label ? (
            <div className="about-hero__actions">
              <a className="about-hero__btn about-hero__btn--primary" href={cta.href}>
                <span>{cta.label}</span>
                <span className="about-hero__btn-icon" aria-hidden="true">
                  <span className="about-hero__btn-arrow">→</span>
                </span>
              </a>
            </div>
          ) : null}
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
                src={resolveMediaUrl(primaryImage.src)}
                alt={primaryImage.alt || ''}
              />
            </div>
          </figure>

          <figure className="about-hero__shot about-hero__shot--secondary">
            <span className="about-hero__shot-border" aria-hidden="true" />
            <div className="about-hero__shot-frame">
              <img
                className="about-hero__image"
                src={resolveMediaUrl(secondaryImage.src)}
                alt={secondaryImage.alt || ''}
              />
            </div>
          </figure>

          <ul className="about-hero__facts" aria-label="How we work">
            {facts.map(({ id, label, detail }) => (
              <li key={id || label} className="about-hero__fact">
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
