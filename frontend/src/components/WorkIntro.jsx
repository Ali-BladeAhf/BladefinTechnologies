'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/WorkIntro.css'

gsap.registerPlugin(ScrollTrigger)

const gallery = [
  {
    className: 'work-intro__shot--wide',
    src: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
    alt: 'Team reviewing delivery outcomes around a shared workspace',
  },
  {
    className: 'work-intro__shot--left',
    src: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80',
    alt: 'Laptop with analytics dashboards from a live platform',
  },
  {
    className: 'work-intro__shot--right',
    src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80',
    alt: 'Collaborative delivery session with enterprise stakeholders',
  },
]

export default function WorkIntro() {
  const sectionRef = useRef(null)
  const work = useAppSelector(selectContentData('work')) || {}
  const workIntro = work.intro || {}
  const workCommon = work.common || { items: [] }

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.work-intro__eyebrow, .work-intro__title, .work-intro__text',
      section,
    )
    const commonBits = gsap.utils.toArray(
      '.work-intro__common-eyebrow, .work-intro__common-title',
      section,
    )
    const items = gsap.utils.toArray('.work-intro__item', section)
    const shots = gsap.utils.toArray('.work-intro__shot', section)
    const images = gsap.utils.toArray('.work-intro__image', section)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(commonBits, { autoAlpha: 0, y: reduceMotion ? 0 : 22 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(shots, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
      gsap.set(images, { scale: reduceMotion ? 1 : 1.08 })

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
    }, section)

    return () => ctx.revert()
  }, [])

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
              {workIntro.eyebrow}
            </p>
            <h2 id="work-intro-heading" className="work-intro__title">
              {workIntro.title}
            </h2>
            <p className="work-intro__text">{workIntro.text}</p>
          </div>

          <div className="work-intro__common">
            <p className="work-intro__common-eyebrow">{workCommon.eyebrow}</p>
            <h3 className="work-intro__common-title">{workCommon.title}</h3>

            <ul className="work-intro__list" aria-label={workCommon.title}>
              {workCommon.items.map((item) => (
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
          {gallery.map((photo) => (
            <figure key={photo.className} className={`work-intro__shot ${photo.className}`}>
              <span className="work-intro__shot-border" aria-hidden="true" />
              <div className="work-intro__shot-frame">
                <img
                  className="work-intro__image"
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
