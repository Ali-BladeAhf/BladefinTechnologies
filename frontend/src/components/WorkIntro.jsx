'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectWorkIntroSection } from '../store/slices/work/workIntroSlice'
import '../styles/WorkIntro.css'

gsap.registerPlugin(ScrollTrigger)

const GALLERY_CLASS = {
  wide: 'work-intro__shot--wide',
  left: 'work-intro__shot--left',
  right: 'work-intro__shot--right',
}

export default function WorkIntro() {
  const section = useAppSelector(selectWorkIntroSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.work-intro__eyebrow, .work-intro__title, .work-intro__text',
      root,
    )
    const commonBits = gsap.utils.toArray(
      '.work-intro__common-eyebrow, .work-intro__common-title',
      root,
    )
    const items = gsap.utils.toArray('.work-intro__item', root)
    const shots = gsap.utils.toArray('.work-intro__shot', root)
    const images = gsap.utils.toArray('.work-intro__image', root)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(commonBits, { autoAlpha: 0, y: reduceMotion ? 0 : 22 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(shots, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(images, { scale: reduceMotion ? 1 : 1.08 })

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
            duration: reduceMotion ? 0.01 : 0.7,
            stagger: reduceMotion ? 0 : 0.1,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.28',
        )
        .to(
          images,
          {
            scale: 1,
            duration: reduceMotion ? 0.01 : 0.95,
            stagger: reduceMotion ? 0 : 0.1,
            ease: 'power3.out',
          },
          '<',
        )
        .to(
          commonBits,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.55,
            stagger: reduceMotion ? 0 : 0.06,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.4',
        )
        .to(
          items,
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.6,
            stagger: reduceMotion ? 0 : 0.08,
            ease: 'power3.out',
          },
          reduceMotion ? 0 : '-=0.25',
        )
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const common = section.common || { items: [] }
  const gallery = section.gallery || []

  return (
    <section
      ref={sectionRef}
      className="work-intro"
      id="work-intro"
      aria-labelledby="work-intro-heading"
    >
      <div className="work-intro__inner">
        <div className="work-intro__copy">
          <div className="work-intro__lead">
            <p className="work-intro__eyebrow">
              <span className="work-intro__eyebrow-line" aria-hidden="true" />
              {section.eyebrow}
            </p>
            <h2 id="work-intro-heading" className="work-intro__title">
              {section.title}
            </h2>
            <p className="work-intro__text">{section.text}</p>
          </div>

          <div className="work-intro__common">
            <p className="work-intro__common-eyebrow">{common.eyebrow}</p>
            <h3 className="work-intro__common-title">{common.title}</h3>

            <ul className="work-intro__list" aria-label={common.title}>
              {(common.items || []).map((item) => (
                <li key={item.title} className="work-intro__item">
                  <span className="work-intro__mark" aria-hidden="true" />
                  <div className="work-intro__body">
                    <h4 className="work-intro__item-title">{item.title}</h4>
                    <p className="work-intro__item-text">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="work-intro__gallery" aria-label="Delivery and collaboration moments">
          {gallery.map((photo, index) => (
            <figure
              key={photo.id || photo.src || index}
              className={`work-intro__shot ${
                GALLERY_CLASS[photo.variant] || GALLERY_CLASS.wide
              }`}
            >
              <span className="work-intro__shot-border" aria-hidden="true" />
              <div className="work-intro__shot-frame">
                <img
                  className="work-intro__image"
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
