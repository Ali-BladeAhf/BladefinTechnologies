'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectIndustriesServeSection } from '../store/slices/industries/industriesServeSlice'
import '../styles/IndustriesServe.css'

gsap.registerPlugin(ScrollTrigger)

export default function IndustriesServe() {
  const section = useAppSelector(selectIndustriesServeSection)
  const sectionRef = useRef(null)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    const cards = gsap.utils.toArray('.industries-serve__card', root)

    const ctx = gsap.context(() => {
      cards.forEach((card, index) => {
        const media = card.querySelector('.industries-serve__card-media')
        const image = card.querySelector('.industries-serve__card-image')
        const bodyBits = gsap.utils.toArray(
          '.industries-serve__card-title, .industries-serve__card-text',
          card,
        )
        const tilt = index % 2 === 0 ? -4.2 : 3.6
        const rise = 56 + (index % 3) * 14

        gsap.set(card, {
          autoAlpha: 0,
          y: rise,
          rotate: tilt,
          scale: 0.9,
          transformOrigin: '50% 85%',
        })
        if (media) {
          gsap.set(media, {
            clipPath: 'inset(14% 10% 18% 10% round 0.85rem)',
          })
        }
        if (image) gsap.set(image, { scale: 1.28, transformOrigin: '50% 40%' })
        if (bodyBits.length) gsap.set(bodyBits, { autoAlpha: 0, y: 16 })

        const pinTl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 90%',
            once: true,
          },
          defaults: { ease: 'power3.out' },
        })

        pinTl
          .to(card, {
            autoAlpha: 1,
            y: 0,
            rotate: 0,
            scale: 1,
            duration: 0.95,
            ease: 'power4.out',
          })
          .to(
            media,
            {
              clipPath: 'inset(0% 0% 0% 0% round 0.85rem)',
              duration: 1.05,
              ease: 'power3.inOut',
            },
            0.05,
          )
          .to(
            image,
            {
              scale: 1,
              duration: 1.25,
              ease: 'power2.out',
              onComplete: () => {
                gsap.set(image, { clearProps: 'transform' })
              },
            },
            0,
          )
          .to(
            bodyBits,
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.55,
              stagger: 0.08,
              ease: 'power2.out',
            },
            0.45,
          )
      })
    }, root)

    return () => ctx.revert()
  }, [section])

  if (!section) return null

  const leads = section.leads || []
  const industries = section.industries || []
  const cta = section.cta || {}

  return (
    <section
      ref={sectionRef}
      className="industries-serve"
      id="industries-serve"
      aria-labelledby="industries-serve-heading"
    >
      <div className="industries-serve__inner">
        <div className="industries-serve__heading">
          <p className="industries-serve__eyebrow">{section.eyebrow}</p>
          <h2 id="industries-serve-heading" className="industries-serve__title">
            {section.title}
          </h2>
        </div>

        <div className="industries-serve__copy">
          {leads.map((lead, index) => (
            <p key={index} className="industries-serve__lead">
              {lead}
            </p>
          ))}
        </div>
      </div>

      <div className="industries-serve__board" aria-label="Industries">
        {industries.map((item, index) => (
          <article
            key={item.id || index}
            id={item.id}
            className={`industries-serve__card industries-serve__card--${item.ratio || 'a'}`}
          >
            <div className="industries-serve__card-media">
              <img
                className="industries-serve__card-image"
                src={resolveMediaUrl(item.image)}
                alt={item.alt || ''}
                loading={index < 4 ? 'eager' : 'lazy'}
              />
            </div>
            <div className="industries-serve__card-body">
              <h3 className="industries-serve__card-title">{item.title}</h3>
              <p className="industries-serve__card-text">{item.text}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="industries-serve__footer">
        <p className="industries-serve__footer-text">{section.footerText}</p>

        <div className="industries-serve__footer-aside">
          <p className="industries-serve__footer-note">{section.footerNote}</p>
          {cta.href && cta.label ? (
            <Link className="industries-serve__cta" href={cta.href}>
              <span>{cta.label}</span>
              <span className="industries-serve__cta-icon" aria-hidden="true">
                <span className="industries-serve__cta-arrow">→</span>
              </span>
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}
