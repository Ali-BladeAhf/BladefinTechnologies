'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { imagesFromGallery } from '../lib/serviceGalleries'
import { CLIP_PATHS, CLIP_PATHS_ALT } from '../content/clipPaths'
import '../styles/ServiceOverview.css'

gsap.registerPlugin(ScrollTrigger)

function resolveShots(block, fallbackKey = 'd365') {
  const fromImages = (block?.images || [])
    .map((img) => ({
      src: resolveMediaUrl(img?.src),
      alt: img?.alt || '',
    }))
    .filter((img) => img.src)
    .slice(0, 2)

  if (fromImages.length) return fromImages

  return imagesFromGallery(block?.gallery, fallbackKey)
    .map((img) => ({
      src: resolveMediaUrl(img?.src),
      alt: img?.alt || '',
    }))
    .filter((img) => img.src)
    .slice(0, 2)
}

function OverviewCopy({ block, headingId }) {
  const paragraphs = Array.isArray(block?.paragraphs) ? block.paragraphs : []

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
        {paragraphs.map((line) => (
          <p key={line} className="service-overview__text">
            {line}
          </p>
        ))}
      </div>
    </div>
  )
}

function OverviewMedia({ shots, label, variant, clipPaths }) {
  if (!shots.length) return null

  return (
    <div
      className={`service-overview__media service-overview__media--${variant}`}
      aria-label={label}
    >
      <span className="service-overview__plate" aria-hidden="true" />
      <div className="service-overview__stack">
        {shots.map((shot, index) => {
          const clipPath = clipPaths[index] || clipPaths[0]
          return (
            <figure
              key={`${label}-${shot.src}-${index}`}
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
  const overviewShots = resolveShots(overview, 'd365')
  const deliveryShots = resolveShots(delivery, 'power')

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
            clipPaths={[CLIP_PATHS[2], CLIP_PATHS_ALT[0]]}
          />
          <OverviewCopy block={delivery} headingId={deliveryHeadingId} />
        </div>
      ) : null}
    </section>
  )
}
