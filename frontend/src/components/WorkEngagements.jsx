'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/WorkEngagements.css'

gsap.registerPlugin(ScrollTrigger)

export default function WorkEngagements() {
  const sectionRef = useRef(null)
  const work = useAppSelector(selectContentData('work')) || {}
  const workEngagements = work.engagements || { items: [] }

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.work-cases__eyebrow, .work-cases__title, .work-cases__lead',
      section,
    )
    const items = gsap.utils.toArray('.work-cases__item', section)

    const ctx = gsap.context(() => {
      gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
      gsap.set(items, { autoAlpha: 0, y: reduceMotion ? 0 : 32 })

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
            duration: reduceMotion ? 0.01 : 0.7,
            stagger: reduceMotion ? 0 : 0.12,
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
      className="work-cases"
      id="work-engagements"
      aria-labelledby="work-cases-heading"
    >
      <div className="work-cases__inner">
        <header className="work-cases__header">
          <p className="work-cases__eyebrow">
            <span className="work-cases__eyebrow-line" aria-hidden="true" />
            {workEngagements.eyebrow}
          </p>
          <h2 id="work-cases-heading" className="work-cases__title">
            {workEngagements.title}
          </h2>
          <p className="work-cases__lead">{workEngagements.lead}</p>
        </header>

        <div className="work-cases__list">
          {workEngagements.items.map((item, index) => (
            <article key={item.id} className="work-cases__item">
              <div className="work-cases__meta">
                <span className="work-cases__index" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <p className="work-cases__client">{item.client}</p>
                <h3 className="work-cases__focus">{item.focus}</h3>
                {item.tag ? <p className="work-cases__tag">{item.tag}</p> : null}
                {item.image ? (
                  <figure className="work-cases__media">
                    <span className="work-cases__media-border" aria-hidden="true" />
                    <div className="work-cases__media-frame">
                      <img
                        className="work-cases__image"
                        src={item.image.src}
                        alt={item.image.alt}
                        loading="lazy"
                      />
                    </div>
                  </figure>
                ) : null}
              </div>

              <div className="work-cases__fields">
                {item.fields.map((field) => (
                  <div key={field.label} className="work-cases__field">
                    <h4 className="work-cases__label">{field.label}</h4>
                    <p className="work-cases__text">{field.text}</p>
                  </div>
                ))}
                {item.note ? <p className="work-cases__note">{item.note}</p> : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
