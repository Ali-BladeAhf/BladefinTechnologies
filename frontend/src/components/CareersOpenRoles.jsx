'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CLIP_PATHS, CLIP_PATHS_ALT } from '../content/clipPaths'
import CareersApplyModal from './CareersApplyModal'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/CareersOpenRoles.css'

gsap.registerPlugin(ScrollTrigger)

const OVERLAY_CLASS = [
  'careers-roles__card-overlay--low',
  'careers-roles__card-overlay--high',
  'careers-roles__card-overlay--low',
]

export default function CareersOpenRoles() {
  const sectionRef = useRef(null)
  const [applyOpen, setApplyOpen] = useState(false)
  const [activeRole, setActiveRole] = useState({ title: '', location: '' })
  const careers = useAppSelector(selectContentData('careers')) || {}
  const careerTracks = careers.tracks || []

  const openApply = (track) => {
    setActiveRole({
      title: track.title,
      location: track.location,
    })
    setApplyOpen(true)
  }

  const closeApply = () => {
    setApplyOpen(false)
  }

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.careers-roles__intro, .careers-roles__panel',
      section,
    )
    const cards = gsap.utils.toArray('.careers-roles__card', section)

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add('(max-width: 980px)', () => {
        // Keep cards always visible on small screens — avoids stuck autoAlpha: 0
        gsap.set(cards, { autoAlpha: 1, y: 0, clearProps: 'transform' })
        gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 20 })

        gsap.to(introBits, {
          autoAlpha: 1,
          y: 0,
          duration: reduceMotion ? 0.01 : 0.55,
          stagger: reduceMotion ? 0 : 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 90%',
            once: true,
            invalidateOnRefresh: true,
          },
        })
      })

      mm.add('(min-width: 981px)', () => {
        gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 28 })
        gsap.set(cards, { autoAlpha: 0, y: reduceMotion ? 0 : 36 })

        gsap
          .timeline({
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
              invalidateOnRefresh: true,
            },
          })
          .to(introBits, {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.01 : 0.65,
            stagger: reduceMotion ? 0 : 0.1,
            ease: 'power3.out',
          })
          .to(
            cards,
            {
              autoAlpha: 1,
              y: 0,
              duration: reduceMotion ? 0.01 : 0.7,
              stagger: reduceMotion ? 0 : 0.12,
              ease: 'power3.out',
              clearProps: 'transform',
            },
            reduceMotion ? 0 : '-=0.25',
          )
      })

      return () => mm.revert()
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="careers-roles"
      id="open-roles"
      aria-labelledby="careers-roles-heading"
    >
      <div className="careers-roles__atmosphere" aria-hidden="true" />

      <div className="careers-roles__inner">
        <div className="careers-roles__intro">
          <div className="careers-roles__eyebrow">
            <span className="careers-roles__eyebrow-text">
              {careers.eyebrow || 'Open Roles'}
            </span>
            <span className="careers-roles__eyebrow-line" aria-hidden="true" />
          </div>

          <h2 id="careers-roles-heading" className="careers-roles__title">
            {careers.title || 'Where specialists grow with the work'}
          </h2>
        </div>

        <aside className="careers-roles__panel">
          <p className="careers-roles__track-label">
            {careers.panelLabel || 'Career Tracks'}
          </p>
          <p className="careers-roles__text">
            {careers.panelText ||
              'Six practice tracks spanning Dynamics 365, Salesforce, Power Platform, Azure, CRM, and architecture.'}
          </p>
        </aside>

        <ul className="careers-roles__grid" aria-label="Career tracks">
          {careerTracks.map((track, index) => {
            const styleIndex = index % 3
            const clipPath =
              index < 3 ? CLIP_PATHS[styleIndex] : CLIP_PATHS_ALT[styleIndex]

            return (
              <li
                key={track.id}
                className={`careers-roles__card${track.offset ? ' careers-roles__card--offset' : ''}`}
                style={{ clipPath }}
              >
                <div className="careers-roles__card-shell" style={{ clipPath }}>
                  <div className="careers-roles__card-logo-wrap" aria-hidden="true">
                    <img
                      className="careers-roles__card-logo"
                      src={track.logo}
                      alt=""
                      loading="lazy"
                    />
                  </div>

                  <dl className="careers-roles__meta">
                    <div className="careers-roles__meta-item">
                      <dt>Experience</dt>
                      <dd>{track.experience}</dd>
                    </div>
                    <div className="careers-roles__meta-item">
                      <dt>Vacancies</dt>
                      <dd>{track.vacancies}</dd>
                    </div>
                    <div className="careers-roles__meta-item">
                      <dt>Gender</dt>
                      <dd>{track.gender}</dd>
                    </div>
                    <div className="careers-roles__meta-item">
                      <dt>Location</dt>
                      <dd>{track.location}</dd>
                    </div>
                  </dl>

                  <div
                    className={`careers-roles__card-overlay ${OVERLAY_CLASS[styleIndex]}`}
                  >
                    <p className="careers-roles__card-title">
                      <span
                        className="careers-roles__card-title-back"
                        aria-hidden="true"
                      >
                        {track.title}
                      </span>
                      <span className="careers-roles__card-title-front">
                        {track.title}
                      </span>
                    </p>
                    <p className="careers-roles__card-text">{track.text}</p>

                    <button
                      type="button"
                      className="careers-roles__btn"
                      onClick={() => openApply(track)}
                    >
                      <span>Apply Now</span>
                      <span className="careers-roles__btn-icon" aria-hidden="true">
                        <span className="careers-roles__btn-arrow">→</span>
                      </span>
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <CareersApplyModal
        open={applyOpen}
        roleTitle={activeRole.title}
        roleLocation={activeRole.location}
        onClose={closeApply}
      />
    </section>
  )
}
