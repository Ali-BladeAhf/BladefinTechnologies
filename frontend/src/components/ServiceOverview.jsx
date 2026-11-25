'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import d365Image01 from '../assets/images/hero/d365-01.jpg'
import d365Image02 from '../assets/images/hero/d365-02.jpg'
import powerImage01 from '../assets/images/hero/power-01.jpg'
import powerImage02 from '../assets/images/hero/power-02.jpg'
import cloudImage01 from '../assets/images/hero/cloud-01.jpg'
import cloudImage02 from '../assets/images/hero/cloud-02.jpg'
import { assetSrc } from '../lib/asset'
import { CLIP_PATHS, CLIP_PATHS_ALT } from '../content/clipPaths'
import '../styles/ServiceOverview.css'

gsap.registerPlugin(ScrollTrigger)

const galleries = {
  d365: [
    {
      src: assetSrc(d365Image01),
      alt: 'Enterprise team collaborating on ERP delivery',
    },
    {
      src: assetSrc(d365Image02),
      alt: 'Operations analytics dashboard for finance and supply chain',
    },
  ],
  power: [
    {
      src: assetSrc(powerImage01),
      alt: 'Analytics and data visualization for business apps',
    },
    {
      src: assetSrc(powerImage02),
      alt: 'Product team designing connected apps and workflows',
    },
  ],
  cloud: [
    {
      src: assetSrc(cloudImage01),
      alt: 'Cloud infrastructure and modern platform operations',
    },
    {
      src: assetSrc(cloudImage02),
      alt: 'Engineers collaborating on cloud and AI delivery',
    },
  ],
}

function OverviewCopy({ block, headingId }) {
  return (
    <div className="service-overview__copy">
      <p className="service-overview__eyebrow">
        <span className="service-overview__eyebrow-line" aria-hidden="true" />
        {block.eyebrow}
      </p>
      <h2 id={headingId} className="service-overview__title">
        {block.title}
      </h2>
      <div className="service-overview__body">
        {block.paragraphs.map((line) => (
          <p key={line} className="service-overview__text">
            {line}
          </p>
        ))}
      </div>
    </div>
  )
}

function OverviewMedia({ shots, label, variant, clipPaths }) {
  return (
    <div
      className={`service-overview__media service-overview__media--${variant}`}
      aria-label={label}
    >
      <span className="service-overview__plate" aria-hidden="true" />
      <div className="service-overview__stack">
        {shots.slice(0, 2).map((shot, index) => {
          const clipPath = clipPaths[index]
          return (
            <figure
              key={`${label}-${shot.src}`}
              className={`service-overview__shot service-overview__shot--${index + 1}`}
            >
              <span
                className="service-overview__shot-border"
                style={{ clipPath }}
                aria-hidden="true"
              />
              <div className="service-overview__shot-frame" style={{ clipPath }}>
                <img
                  className="service-overview__image"
                  src={shot.src}
                  alt={shot.alt}
                  loading="lazy"
                  style={{ clipPath }}
                />
              </div>
            </figure>
          )
        })}
      </div>
    </div>
  )
}

function animateRow(row, reduceMotion) {
  const copyBits = gsap.utils.toArray(
    '.service-overview__eyebrow, .service-overview__title, .service-overview__text',
    row,
  )
  const mediaBits = gsap.utils.toArray('.service-overview__shot', row).slice(0, 2)

  gsap.set(copyBits, { autoAlpha: 0, y: reduceMotion ? 0 : 26 })
  gsap.set(mediaBits, { autoAlpha: 0, y: reduceMotion ? 0 : 36 })

  gsap
    .timeline({
      scrollTrigger: {
        trigger: row,
        start: 'top 78%',
        once: true,
      },
    })
    .to(copyBits, {
      autoAlpha: 1,
      y: 0,
      duration: reduceMotion ? 0.01 : 0.65,
      stagger: reduceMotion ? 0 : 0.08,
      ease: 'power3.out',
    })
    .to(
      mediaBits,
      {
        autoAlpha: 1,
        y: 0,
        duration: reduceMotion ? 0.01 : 0.75,
        stagger: reduceMotion ? 0 : 0.12,
        ease: 'power3.out',
        clearProps: 'transform',
      },
      reduceMotion ? 0 : '-=0.28',
    )
}

export default function ServiceOverview({ service }) {
  const sectionRef = useRef(null)
  const overview = service?.overview
  const delivery = service?.delivery
  const overviewShots = galleries[overview?.gallery] ?? galleries.d365
  const deliveryShots = galleries[delivery?.gallery] ?? galleries.power

  useEffect(() => {
    const section = sectionRef.current
    if (!section || !overview) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const rows = gsap.utils.toArray('.service-overview__row', section)

    const ctx = gsap.context(() => {
      rows.forEach((row) => animateRow(row, reduceMotion))
    }, section)

    return () => ctx.revert()
  }, [overview, delivery, service?.slug])

  if (!overview) return null

  const overviewHeadingId = `service-overview-heading-${service.slug}`
  const deliveryHeadingId = `service-delivery-heading-${service.slug}`

  return (
    <section
      ref={sectionRef}
      className="service-overview"
      id={`service-overview-${service.slug}`}
      aria-labelledby={overviewHeadingId}
    >
      <div className="service-overview__row">
        <OverviewCopy block={overview} headingId={overviewHeadingId} />
        <OverviewMedia
          shots={overviewShots}
          label={`${service.title} practice moments`}
          variant="practice"
          clipPaths={[CLIP_PATHS[0], CLIP_PATHS[1]]}
        />
      </div>

      {delivery ? (
        <div className="service-overview__row service-overview__row--flip">
          <OverviewMedia
            shots={deliveryShots}
            label={`${service.title} delivery moments`}
            variant="delivery"
            clipPaths={[CLIP_PATHS[2], CLIP_PATHS_ALT[1]]}
          />
          <OverviewCopy block={delivery} headingId={deliveryHeadingId} />
        </div>
      ) : null}
    </section>
  )
}
