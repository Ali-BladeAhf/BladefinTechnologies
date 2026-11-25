'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppIcon from './AppIcon'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/OurCulture.css'

gsap.registerPlugin(ScrollTrigger)

const gallery = [
  {
    src: 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=900&q=80',
    alt: 'Modern workspace ready for focused delivery work',
  },
  {
    src: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
    alt: 'Developer workstation with code on screen',
  },
  {
    src: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
    alt: 'Engineering desk with monitor and keyboard',
  },
]

export default function OurCulture() {
  const location = useAppSelector(selectContentData('location')) || {}
  const LOCATION_DELIVERY = location.delivery || ''
  const culturePoints = [
    {
      title: 'One Continuous Partnership',
      text: 'We stay with you from discovery and design through implementation, integration, and support, so advice and delivery never drift apart.',
      icon: 'lucide:users',
    },
    {
      title: 'Craft and Credibility',
      text: 'Enterprise buyers expect seriousness. We invest in platform expertise, disciplined delivery, and communication that speaks to IT, operations, and finance leaders.',
      icon: 'lucide:graduation-cap',
    },
    {
      title: 'US Hub, Global Delivery',
      text: LOCATION_DELIVERY,
      icon: 'lucide:globe-2',
    },
  ]
  const sectionRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.culture__eyebrow, .culture__title, .culture__lead',
      section,
    )
    const items = gsap.utils.toArray('.culture__item', section)
    const shots = gsap.utils.toArray('.culture__shot', section)
    const images = gsap.utils.toArray('.culture__image', section)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(shots, { autoAlpha: 0, y: reduceMotion ? 0 : 36 })
      gsap.set(images, { scale: reduceMotion ? 1 : 1.14 })

      gsap
        .timeline({
          scrollTrigger: {
            trigger: section,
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
    }, section)

    return () => ctx.revert()
  }, [])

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
            <p className="culture__eyebrow">People</p>
            <h2 id="culture-heading" className="culture__title">
              Our Culture
            </h2>
            <p className="culture__lead">
              Bladefin Technologies works with US and international enterprises
              that need a firm equally strong at consulting and implementation.
              Our culture is how we keep that promise, durable craft, clear
              ownership, and outcomes that hold up in production.
            </p>
          </header>

          <ul className="culture__list">
            {culturePoints.map(({ title, text, icon }) => (
              <li key={title} className="culture__item">
                <span className="culture__mark" aria-hidden="true">
                  <AppIcon icon={icon} size={16} strokeWidth={2.2} />
                </span>
                <div className="culture__body">
                  <h3 className="culture__item-title">{title}</h3>
                  <p className="culture__item-text">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="culture__gallery" aria-label="Culture and craft moments">
          {gallery.map((photo, index) => (
            <figure
              key={photo.src}
              className={`culture__shot culture__shot--${index + 1}`}
            >
              <span className="culture__shot-border" aria-hidden="true" />
              <div className="culture__shot-frame">
                <img
                  className="culture__image"
                  src={photo.src}
                  alt={photo.alt}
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
