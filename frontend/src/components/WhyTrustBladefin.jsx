'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppIcon from './AppIcon'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectWhyTrustSection } from '../store/slices/about/whyTrustSlice'
import '../styles/WhyTrustBladefin.css'

gsap.registerPlugin(ScrollTrigger)

export default function WhyTrustBladefin() {
  const section = useAppSelector(selectWhyTrustSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.why-trust__eyebrow, .why-trust__title, .why-trust__lead',
      root,
    )
    const shots = gsap.utils.toArray('.why-trust__shot', root)
    const frames = gsap.utils.toArray('.why-trust__shot-frame', root)
    const images = gsap.utils.toArray('.why-trust__image', root)
    const items = gsap.utils.toArray('.why-trust__item', root)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(shots, { autoAlpha: 0, y: reduceMotion ? 0 : 36 })
      gsap.set(images, { scale: reduceMotion ? 1 : 1.16 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })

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
          shots,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.8,
            stagger: reduceMotion ? 0 : 0.12,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.3',
        )
        .to(
          images,
          {
            scale: 1,
            duration: reduceMotion ? 0.01 : 1.1,
            stagger: reduceMotion ? 0 : 0.12,
            ease: 'power3.out',
          },
          '<',
        )

      items.forEach((item) => {
        gsap.to(item, {
          autoAlpha: 1,
          y: 0,
          duration: reduceMotion ? 0.01 : 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: item,
            start: 'top 88%',
            once: true,
          },
        })
      })

      if (!reduceMotion) {
        frames.forEach((frame) => {
          const image = frame.querySelector('.why-trust__image')
          if (!image) return
          gsap.fromTo(
            image,
            { yPercent: -5 },
            {
              yPercent: 5,
              ease: 'none',
              scrollTrigger: {
                trigger: frame,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        })
      }
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const gallery = section.gallery || []
  const reasons = section.reasons || []

  return (
    <section
      ref={sectionRef}
      className="why-trust"
      id="why-trust"
      aria-labelledby="why-trust-heading"
    >
      <div className="why-trust__inner">
        <header className="why-trust__intro">
          <p className="why-trust__eyebrow">{section.eyebrow}</p>
          <h2 id="why-trust-heading" className="why-trust__title">
            {section.title}
          </h2>
          <p className="why-trust__lead">{section.lead}</p>

          <div className="why-trust__gallery" aria-label="Team and delivery moments">
            {gallery.map((photo, index) => (
              <figure
                key={photo.id || photo.src || index}
                className={`why-trust__shot why-trust__shot--${index + 1}`}
              >
                <span className="why-trust__shot-border" aria-hidden="true" />
                <div className="why-trust__shot-frame">
                  <img
                    className="why-trust__image"
                    src={resolveMediaUrl(photo.src)}
                    alt={photo.alt || ''}
                    loading="lazy"
                  />
                </div>
              </figure>
            ))}
          </div>
        </header>

        <ul className="why-trust__list">
          {reasons.map(({ id, title, text, icon }) => (
            <li key={id || title} className="why-trust__item">
              <span className="why-trust__mark" aria-hidden="true">
                <AppIcon icon={icon} size={15} strokeWidth={2.2} />
              </span>
              <div className="why-trust__body">
                <h3 className="why-trust__item-title">{title}</h3>
                <p className="why-trust__item-text">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
