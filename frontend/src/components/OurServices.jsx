'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppIcon from './AppIcon'
import { resolveServiceIcon } from '../lib/serviceIcons'
import { useAppSelector } from '../store/hooks'
import { selectOurServicesSection } from '../store/slices/home/ourServicesSlice'
import '../styles/OurServices.css'

gsap.registerPlugin(ScrollTrigger)

function getTrackScrollDistance(track) {
  return Math.max(0, track.scrollWidth - window.innerWidth)
}

function getHorizontalScrollEnd(track) {
  return `+=${getTrackScrollDistance(track) + window.innerHeight * 0.35}`
}

function animateHeader(section, reduceMotion) {
  const headerBits = gsap.utils.toArray(
    '.our-services__watermark, .our-services__heading, .our-services__lead',
    section,
  )

  gsap.set(headerBits, { autoAlpha: 0, y: reduceMotion ? 0 : 24 })
  gsap.to(headerBits, {
    autoAlpha: 1,
    y: 0,
    duration: reduceMotion ? 0.01 : 0.65,
    stagger: reduceMotion ? 0 : 0.08,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: section,
      start: 'top 78%',
      once: true,
    },
  })
}

function animateDesktopPanels(section, panels, reduceMotion) {
  gsap.set(panels, {
    autoAlpha: reduceMotion ? 1 : 0,
    y: reduceMotion ? 0 : 48,
    scale: reduceMotion ? 1 : 0.94,
  })

  gsap.to(panels, {
    autoAlpha: 1,
    y: 0,
    scale: 1,
    duration: reduceMotion ? 0.01 : 0.75,
    stagger: reduceMotion ? 0 : 0.08,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: section,
      start: 'top 68%',
      once: true,
    },
  })
}

function pinHorizontalTrack(section, track) {
  gsap.to(track, {
    x: () => -getTrackScrollDistance(track),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => getHorizontalScrollEnd(track),
      pin: true,
      scrub: 0.85,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  })
}

function scrubDesktopImages(section, track, images) {
  images.forEach((img) => {
    gsap.fromTo(
      img,
      { scale: 1.18 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => getHorizontalScrollEnd(track),
          scrub: true,
        },
      },
    )
  })
}

function setupDesktopMotion(section, track, panels, images, reduceMotion) {
  animateDesktopPanels(section, panels, reduceMotion)
  if (reduceMotion) return

  pinHorizontalTrack(section, track)
  scrubDesktopImages(section, track, images)
}

function animateMobilePanel(panel) {
  const img = panel.querySelector('.our-services__panel-image')

  gsap.from(panel, {
    autoAlpha: 0,
    y: 56,
    scale: 0.96,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: panel,
      start: 'top 88%',
      once: true,
    },
  })

  if (!img) return

  gsap.fromTo(
    img,
    { scale: 1.2, yPercent: -6 },
    {
      scale: 1,
      yPercent: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: panel,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    },
  )
}

function setupMobileMotion(panels, reduceMotion) {
  if (reduceMotion) return
  panels.forEach(animateMobilePanel)
}

function setupServicesMotion(section, track) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const panels = gsap.utils.toArray('.our-services__panel', section)
  const images = gsap.utils.toArray('.our-services__panel-image', section)
  const mm = gsap.matchMedia()

  animateHeader(section, reduceMotion)

  mm.add('(min-width: 901px)', () => {
    setupDesktopMotion(section, track, panels, images, reduceMotion)
  })

  mm.add('(max-width: 900px)', () => {
    setupMobileMotion(panels, reduceMotion)
  })

  return mm
}

export default function OurServices() {
  const sectionRef = useRef(null)
  const trackRef = useRef(null)
  const cmsSection = useAppSelector(selectOurServicesSection)
  const serviceCatalog = useAppSelector((s) => s.services.items)
  const services = serviceCatalog.map((service) => ({
    id: service.id,
    path: service.path,
    icon: resolveServiceIcon(service.slug, service.icon),
    title: service.title,
    text: service.summary,
    image: service.panelImage || '',
  }))

  useEffect(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (!cmsSection || !section || !track || services.length === 0) return

    const ctx = gsap.context(() => {
      setupServicesMotion(section, track)
    }, section)

    return () => ctx.revert()
  }, [cmsSection, services.length])

  if (!cmsSection) return null

  return (
    <section
      ref={sectionRef}
      className="our-services"
      id="services"
      aria-labelledby="our-services-heading"
    >
      <div className="our-services__header">
        <div className="our-services__header-copy">
          <h2 id="our-services-heading" className="our-services__watermark">
            {cmsSection.watermark}
          </h2>
          <p className="our-services__heading">{cmsSection.heading}</p>
          <p className="our-services__lead">{cmsSection.lead}</p>
        </div>
      </div>

      <div className="our-services__viewport">
        <ul ref={trackRef} className="our-services__track">
          {services.map(({ id, path, icon, title, text, image }, i) => (
            <li key={title} id={id} className="our-services__panel">
              <div className="our-services__panel-media" aria-hidden="true">
                <img
                  className="our-services__panel-image"
                  src={image}
                  alt=""
                  loading="lazy"
                />
                <span className="our-services__panel-shade" />
              </div>

              <span className="our-services__index" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>

              <span className="our-services__icon" aria-hidden="true">
                <AppIcon
                  icon={icon}
                  size={22}
                  strokeWidth={1.6}
                  className="our-services__glyph"
                />
              </span>

              <div className="our-services__body">
                <h3 className="our-services__title">{title}</h3>
                <p className="our-services__text">{text}</p>
                <Link className="our-services__link" href={path}>
                  <span>Learn More</span>
                  <span className="our-services__link-icon" aria-hidden="true">
                    <span className="our-services__link-arrow">→</span>
                  </span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
