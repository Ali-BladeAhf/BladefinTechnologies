'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppIcon from './AppIcon'
import '../styles/WhyTrustBladefin.css'

gsap.registerPlugin(ScrollTrigger)

const leadCopy =
  'Helps IT, operations, finance, and transformation leaders take enterprise platforms from strategy to production. Advise on Dynamics 365, Salesforce, Power Platform, Azure, Copilot, and applied AI. Implement, integrate, and support so the systems last.'

const gallery = [
  {
    src: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1000&q=80',
    alt: 'Enterprise team in a strategy workshop',
  },
  {
    src: 'https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?auto=format&fit=crop&w=900&q=80',
    alt: 'Technology leader presenting platform outcomes',
  },
]

const reasons = [
  {
    title: 'Advise and build',
    text: 'Strategy and advisory through design, build, deployment, integration, and ongoing support.',
    icon: 'lucide:compass',
  },
  {
    title: 'Platform depth',
    text: 'Specialists in Microsoft Dynamics 365, Power Platform, Salesforce, cloud, and AI.',
    icon: 'lucide:layers',
  },
  {
    title: 'US enterprise focus',
    text: 'Headquartered at 25216 135th Ave SE, Kent, WA 98042-3422, USA. We serve US clients onshore and offshore.',
    icon: 'lucide:building-2',
  },
  {
    title: 'Outcome language',
    text: 'Faster close, cleaner data, higher adoption, and measurable results, not jargon.',
    icon: 'lucide:target',
  },
  {
    title: 'Durable craft',
    text: 'Built to last, not just to ship, platforms designed for production use and long-term support.',
    icon: 'lucide:hammer',
  },
  {
    title: 'Global delivery',
    text: 'Offshore delivery teams in Pakistan and Dubai, scaled under US leadership and accountability.',
    icon: 'lucide:globe-2',
  },
]

export default function WhyTrustBladefin() {
  const sectionRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.why-trust__eyebrow, .why-trust__title, .why-trust__lead',
      section,
    )
    const shots = gsap.utils.toArray('.why-trust__shot', section)
    const frames = gsap.utils.toArray('.why-trust__shot-frame', section)
    const images = gsap.utils.toArray('.why-trust__image', section)
    const items = gsap.utils.toArray('.why-trust__item', section)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(shots, { autoAlpha: 0, y: reduceMotion ? 0 : 36 })
      gsap.set(images, { scale: reduceMotion ? 1 : 1.16 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })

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
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="why-trust"
      id="why-trust"
      aria-labelledby="why-trust-heading"
    >
      <div className="why-trust__inner">
        <header className="why-trust__intro">
          <p className="why-trust__eyebrow">Trust</p>
          <h2 id="why-trust-heading" className="why-trust__title">
            Why Clients Trust Bladefin
          </h2>
          <p className="why-trust__lead">{leadCopy}</p>

          <div className="why-trust__gallery" aria-label="Team and delivery moments">
            {gallery.map((photo, index) => (
              <figure
                key={photo.src}
                className={`why-trust__shot why-trust__shot--${index + 1}`}
              >
                <span className="why-trust__shot-border" aria-hidden="true" />
                <div className="why-trust__shot-frame">
                  <img
                    className="why-trust__image"
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                  />
                </div>
              </figure>
            ))}
          </div>
        </header>

        <ul className="why-trust__list">
          {reasons.map(({ title, text, icon }) => (
            <li key={title} className="why-trust__item">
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
