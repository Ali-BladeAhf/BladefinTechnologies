'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppIcon from './AppIcon'
import { resolveCopy } from '../lib/homeContent'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import { selectOurCultureSection } from '../store/slices/about/ourCultureSlice'
import '../styles/OurCulture.css'

gsap.registerPlugin(ScrollTrigger)

export default function OurCulture() {
  const location = useAppSelector(selectContentData('location')) || {}
  const section = useAppSelector(selectOurCultureSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.culture__eyebrow, .culture__title, .culture__lead',
      root,
    )
    const items = gsap.utils.toArray('.culture__item', root)
    const shots = gsap.utils.toArray('.culture__shot', root)
    const images = gsap.utils.toArray('.culture__image', root)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(shots, { autoAlpha: 0, y: reduceMotion ? 0 : 36 })
      gsap.set(images, { scale: reduceMotion ? 1 : 1.14 })

      gsap
        .timeline({
          scrollTrigger: {
            trigger: root,
            start: 'top 78%',
            once: true,
          },
        })
        .to(introBits, {
          autoAlpha: 1,
          y: 0,
          duration: reduceMotion ? 0.01 : 0.65,
          stagger: reduceMotion ? 0 : 0.08,
          ease: 'power3.out',
        })
        .to(
          items,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.65,
            stagger: reduceMotion ? 0 : 0.1,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.2',
        )
        .to(
          shots,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.75,
            stagger: reduceMotion ? 0 : 0.12,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.35',
        )
        .to(
          images,
          {
            scale: 1,
            duration: reduceMotion ? 0.01 : 1.05,
            stagger: reduceMotion ? 0 : 0.12,
            ease: 'power3.out',
          },
          '<',
        )
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const vars = { LOCATION_DELIVERY: location.delivery || '' }
  const points = section.points || []
  const gallery = section.gallery || []

  return (
    <section
      ref={sectionRef}
      className="culture"
      id="our-culture"
      aria-labelledby="culture-heading"
    >
      <div className="culture__inner">
        <div className="culture__copy">
          <header className="culture__intro">
            <p className="culture__eyebrow">{section.eyebrow}</p>
            <h2 id="culture-heading" className="culture__title">
              {section.title}
            </h2>
            <p className="culture__lead">{section.lead}</p>
          </header>

          <ul className="culture__list">
            {points.map(({ id, title, text, icon }) => (
              <li key={id || title} className="culture__item">
                <span className="culture__mark" aria-hidden="true">
                  <AppIcon icon={icon} size={16} strokeWidth={2.2} />
                </span>
                <div className="culture__body">
                  <h3 className="culture__item-title">{title}</h3>
                  <p className="culture__item-text">{resolveCopy(text, vars)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="culture__gallery" aria-label="Culture and craft moments">
          {gallery.map((photo, index) => (
            <figure
              key={photo.id || photo.src || index}
              className={`culture__shot culture__shot--${index + 1}`}
            >
              <span className="culture__shot-border" aria-hidden="true" />
              <div className="culture__shot-frame">
                <img
                  className="culture__image"
                  src={resolveMediaUrl(photo.src)}
                  alt={photo.alt || ''}
                  loading="lazy"
                />
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
