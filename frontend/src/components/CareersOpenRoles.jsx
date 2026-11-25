'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CLIP_PATHS, CLIP_PATHS_ALT } from '../content/clipPaths'
import CareersApplyModal from './CareersApplyModal'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectCareersOpenRolesSection } from '../store/slices/careers/careersOpenRolesSlice'
import { selectOpenJobs, selectJobsStatus } from '../store/slices/jobsSlice'
import '../styles/CareersOpenRoles.css'

gsap.registerPlugin(ScrollTrigger)

const OVERLAY_CLASS = [
  'careers-roles__card-overlay--low',
  'careers-roles__card-overlay--high',
  'careers-roles__card-overlay--low',
]

function clipPathForIndex(index) {
  const styleIndex = index % 3
  return index < 3 ? CLIP_PATHS[styleIndex] : CLIP_PATHS_ALT[styleIndex]
}

export default function CareersOpenRoles() {
  const sectionRef = useRef(null)
  const [applyOpen, setApplyOpen] = useState(false)
  const [activeRole, setActiveRole] = useState({ title: '', location: '' })
  const section = useAppSelector(selectCareersOpenRolesSection)
  const jobs = useAppSelector(selectOpenJobs)
  const jobsStatus = useAppSelector(selectJobsStatus)

  const openApply = (job) => {
    setActiveRole({
      title: job.title,
      location: job.location,
    })
    setApplyOpen(true)
  }

  const closeApply = () => {
    setApplyOpen(false)
  }

  useEffect(() => {
    const root = sectionRef.current
    if (!root || !section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const introBits = gsap.utils.toArray(
      '.careers-roles__intro, .careers-roles__panel',
      root,
    )
    const cards = gsap.utils.toArray('.careers-roles__card', root)

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add('(max-width: 980px)', () => {
        gsap.set(cards, { autoAlpha: 1, y: 0, clearProps: 'transform' })
        gsap.set(introBits, { autoAlpha: 0, y: reduceMotion ? 0 : 20 })

        gsap.to(introBits, {
          autoAlpha: 1,
          y: 0,
          duration: reduceMotion ? 0.01 : 0.55,
          stagger: reduceMotion ? 0 : 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: root,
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
              trigger: root,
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
    }, root)

    return () => ctx.revert()
  }, [section, jobs])

  if (!section) return null

  const careerTracks = jobs || []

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
              {section.eyebrow || 'Open Roles'}
            </span>
            <span className="careers-roles__eyebrow-line" aria-hidden="true" />
          </div>

          <h2 id="careers-roles-heading" className="careers-roles__title">
            {section.title || 'Take your career to the next level'}
          </h2>
        </div>

        <aside className="careers-roles__panel">
          <p className="careers-roles__track-label">
            {section.panelLabel || 'Career Tracks'}
          </p>
          <p className="careers-roles__text">
            {section.panelText ||
              'Six practice tracks spanning Dynamics 365, Salesforce, Power Platform, Azure, CRM, and architecture.'}
          </p>
        </aside>

        <ul className="careers-roles__grid" aria-label="Career tracks">
          {careerTracks.map((track, index) => {
            const styleIndex = index % 3
            const clipPath = clipPathForIndex(index)
            const useOffset =
              typeof track.offset === 'boolean'
                ? track.offset
                : index % 3 === 1

            return (
              <li
                key={track._id || track.slug || track.id || index}
                className={`careers-roles__card${
                  useOffset ? ' careers-roles__card--offset' : ''
                }`}
                style={{ clipPath }}
              >
                <div className="careers-roles__card-shell" style={{ clipPath }}>
                  <div className="careers-roles__card-logo-wrap" aria-hidden="true">
                    {track.logo ? (
                      <img
                        className="careers-roles__card-logo"
                        src={resolveMediaUrl(track.logo)}
                        alt=""
                        loading="lazy"
                      />
                    ) : null}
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
                    <p className="careers-roles__card-text">
                      {track.text || track.description}
                    </p>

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

        {jobsStatus === 'succeeded' && !careerTracks.length ? (
          <p className="careers-roles__text" style={{ marginTop: '1.5rem' }}>
            No open roles right now. Check back soon.
          </p>
        ) : null}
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
