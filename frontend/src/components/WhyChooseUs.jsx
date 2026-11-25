'use client'

import AppIcon from './AppIcon'
import { resolveCopy } from '../lib/homeContent'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import { selectWhyChooseUsSection } from '../store/slices/home/whyChooseUsSlice'
import '../styles/WhyChooseUs.css'

export default function WhyChooseUs() {
  const location = useAppSelector(selectContentData('location')) || {}
  const section = useAppSelector(selectWhyChooseUsSection)
  if (!section) return null

  const vars = { LOCATION_DELIVERY: location.delivery || '' }
  const highlights = section.highlights || []
  const reasons = (section.reasons || []).map((reason) => ({
    ...reason,
    text: resolveCopy(reason.text, vars),
  }))
  const image = section.image || {}
  const cta = section.cta || {}

  return (
    <section className="why-choose" id="why-us" aria-labelledby="why-choose-heading">
      <div className="why-choose__inner">
        <div className="why-choose__intro">
          <h2 id="why-choose-heading" className="why-choose__title">
            {section.title}
          </h2>

          <ul className="why-choose__highlights" aria-label="Key strengths">
            {highlights.map(({ id, label, icon }) => (
              <li key={id || label} className="why-choose__highlight">
                <span className="why-choose__check" aria-hidden="true">
                  <AppIcon icon={icon} size={13} />
                </span>
                <span>{label}</span>
              </li>
            ))}
          </ul>

          <p className="why-choose__intro-text">
            {resolveCopy(section.intro, vars)}
          </p>
        </div>

        <div className="why-choose__media">
          <figure className="why-choose__figure">
            <img
              className="why-choose__image"
              src={resolveMediaUrl(image.src)}
              alt={image.alt || ''}
            />
          </figure>
        </div>

        <div className="why-choose__after">
          <ul className="why-choose__reasons">
            {reasons.map(({ id, title, text }) => (
              <li key={id || title} className="why-choose__reason">
                <span className="why-choose__reason-dot" aria-hidden="true" />
                <div className="why-choose__reason-body">
                  <h3 className="why-choose__reason-title">{title}</h3>
                  <p className="why-choose__reason-text">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <a className="why-choose__cta" href={cta.href}>
            <span>{cta.label}</span>
            <span className="why-choose__cta-icon" aria-hidden="true">
              <span className="why-choose__cta-arrow">→</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}
