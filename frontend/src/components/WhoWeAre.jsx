'use client'

import AppIcon from './AppIcon'
import { resolveCopy } from '../lib/homeContent'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import { selectWhoWeAreSection } from '../store/slices/home/whoWeAreSlice'
import '../styles/WhoWeAre.css'

export default function WhoWeAre() {
  const location = useAppSelector(selectContentData('location')) || {}
  const section = useAppSelector(selectWhoWeAreSection)
  if (!section) return null

  const vars = { LOCATION_DELIVERY: location.delivery || '' }
  const highlights = section.highlights || []
  const facts = section.facts || []
  const image = section.image || {}
  const cta = section.cta || {}

  return (
    <section className="who-we-are" id="about" aria-labelledby="who-we-are-heading">
      <div className="who-we-are__inner">
        <div className="who-we-are__intro">
          <h2 id="who-we-are-heading" className="who-we-are__title">
            {section.title}
          </h2>

          <ul className="who-we-are__highlights" aria-label="Focus areas">
            {highlights.map(({ id, label, icon }) => (
              <li key={id || label} className="who-we-are__highlight">
                <span className="who-we-are__check" aria-hidden="true">
                  <AppIcon icon={icon} size={13} />
                </span>
                <span>{label}</span>
              </li>
            ))}
          </ul>

          <div className="who-we-are__copy who-we-are__copy--lead">
            <p>{resolveCopy(section.lead, vars)}</p>
          </div>
        </div>

        <div className="who-we-are__media">
          <figure className="who-we-are__figure">
            <img
              className="who-we-are__image"
              src={resolveMediaUrl(image.src)}
              alt={image.alt || ''}
            />
          </figure>
        </div>

        <div className="who-we-are__after">
          <div className="who-we-are__copy who-we-are__copy--more">
            <p>{resolveCopy(section.more, vars)}</p>
          </div>

          <ul className="who-we-are__facts" aria-label="Company facts">
            {facts.map(({ id, value, label }) => (
              <li key={id || value} className="who-we-are__fact">
                <span className="who-we-are__fact-value">{value}</span>
                <span className="who-we-are__fact-label">{label}</span>
              </li>
            ))}
          </ul>

          <a className="who-we-are__cta" href={cta.href}>
            <span>{cta.label}</span>
            <span className="who-we-are__cta-icon" aria-hidden="true">
              <span className="who-we-are__cta-arrow">→</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}
