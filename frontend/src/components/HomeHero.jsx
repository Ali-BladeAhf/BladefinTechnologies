'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import AppIcon from './AppIcon'
import { useAppSelector } from '../store/hooks'
import { selectHeroSection } from '../store/slices/home/heroSlice'
import { resolveMediaUrl } from '../lib/mediaUrl'
import ParticlesBackground from './ParticlesBackground'
import '../styles/HomeHero.css'

function writeSlideContent(refs, slide) {
  const { eyebrow, titleInk, titleAccent, text } = refs
  if (eyebrow) eyebrow.textContent = slide.eyebrow
  if (titleInk) titleInk.textContent = slide.titleInk
  if (titleAccent) titleAccent.textContent = slide.titleAccent
  if (text) text.textContent = slide.text
}

function writeSlideImages(imageEls, slide) {
  slide.images.forEach((image, i) => {
    const el = imageEls[i]
    if (!el) return
    el.src = resolveMediaUrl(image.src)
    el.alt = image.alt
  })
}

export default function HomeHero() {
  const hero = useAppSelector(selectHeroSection)
  const serviceSlides = Array.isArray(hero?.slides) ? hero.slides : []
  const highlights = Array.isArray(hero?.highlights) ? hero.highlights : []
  const primaryCta = hero?.primaryCta
  const secondaryCta = hero?.secondaryCta

  const sectionRef = useRef(null)
  const eyebrowRef = useRef(null)
  const titleInkRef = useRef(null)
  const accentLineRef = useRef(null)
  const titleAccentRef = useRef(null)
  const textRef = useRef(null)
  const slidesRef = useRef(serviceSlides)
  slidesRef.current = serviceSlides

  useEffect(() => {
    const section = sectionRef.current
    if (!section || slidesRef.current.length === 0) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    const refs = {
      eyebrow: eyebrowRef.current,
      titleInk: titleInkRef.current,
      titleAccent: titleAccentRef.current,
      text: textRef.current,
    }
    // Text + button lines share the same masked slide animation.
    // Accent gradient text is wrapped so the transform never hits background-clip.
    const lines = [
      eyebrowRef.current,
      titleInkRef.current,
      accentLineRef.current,
      ...gsap.utils.toArray('.home-hero__btn-line', section),
    ].filter(Boolean)
    const body = textRef.current

    const shotEls = gsap.utils.toArray('.home-hero__shot', section)
    const images = gsap.utils.toArray('.home-hero__image', section)
    const frames = gsap.utils.toArray('.home-hero__shot-frame', section)
    const borders = gsap.utils.toArray('.home-hero__shot-border', section)
    // Photo frames + outer borders share the same clip styles
    const shells = [...frames, ...borders]

    let index = 0
    let busy = false
    let timer
    const floatTweens = []

    const ctx = gsap.context(() => {})

    // Three distinct right-col styles (frames, borders, images — shot shells stay put)
    // 0: vertical wipe  |  1: horizontal wipe  |  2: center iris + flash
    const rightAnims = [
      {
        out(tl, at = 0) {
          tl.to(
            frames,
            {
              clipPath: 'inset(0 0 100% 0)',
              duration: 0.55,
              stagger: 0.08,
              ease: 'power3.inOut',
            },
            at,
          )
            .to(
              borders,
              {
                clipPath: 'inset(0 0 100% 0)',
                duration: 0.55,
                stagger: 0.08,
                ease: 'power3.inOut',
              },
              at + 0.06,
            )
            .to(
              images,
              {
                autoAlpha: 0,
                scale: 1.12,
                filter: 'blur(8px)',
                duration: 0.45,
                stagger: 0.08,
                ease: 'power2.in',
              },
              at + 0.05,
            )
        },
        in(tl, label = 'swap') {
          tl.set(frames, { clipPath: 'inset(100% 0 0 0)' }, label)
            .set(borders, { clipPath: 'inset(100% 0 0 0)' }, label)
            .set(
              images,
              { transition: 'none', autoAlpha: 0, scale: 1.18, filter: 'blur(8px)' },
              label,
            )
            .to(
              frames,
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.85,
                stagger: 0.1,
                ease: 'power3.out',
              },
              label,
            )
            .to(
              borders,
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.85,
                stagger: 0.1,
                ease: 'power3.out',
              },
              `${label}+=0.08`,
            )
            .to(
              images,
              {
                autoAlpha: 1,
                scale: 1,
                filter: 'blur(0px)',
                duration: 1,
                stagger: 0.1,
                ease: 'power3.out',
              },
              label,
            )
        },
      },
      {
        out(tl, at = 0) {
          tl.to(
            frames,
            {
              clipPath: 'inset(0 100% 0 0)',
              duration: 0.55,
              stagger: { each: 0.08, from: 'end' },
              ease: 'power3.inOut',
            },
            at,
          )
            .to(
              borders,
              {
                clipPath: 'inset(0 100% 0 0)',
                duration: 0.55,
                stagger: { each: 0.08, from: 'end' },
                ease: 'power3.inOut',
              },
              at + 0.06,
            )
            .to(
              images,
              {
                autoAlpha: 0,
                xPercent: 18,
                scale: 1.06,
                duration: 0.45,
                stagger: { each: 0.08, from: 'end' },
                ease: 'power2.in',
              },
              at + 0.04,
            )
        },
        in(tl, label = 'swap') {
          tl.set(frames, { clipPath: 'inset(0 0 0 100%)' }, label)
            .set(borders, { clipPath: 'inset(0 0 0 100%)' }, label)
            .set(
              images,
              { transition: 'none', autoAlpha: 0, xPercent: -18, scale: 1.08 },
              label,
            )
            .to(
              frames,
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.85,
                stagger: 0.1,
                ease: 'power3.out',
              },
              label,
            )
            .to(
              borders,
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.85,
                stagger: 0.1,
                ease: 'power3.out',
              },
              `${label}+=0.08`,
            )
            .to(
              images,
              {
                autoAlpha: 1,
                xPercent: 0,
                scale: 1,
                duration: 0.95,
                stagger: 0.1,
                ease: 'expo.out',
              },
              label,
            )
        },
      },
      {
        out(tl, at = 0) {
          tl.to(
            frames,
            {
              clipPath: 'circle(0% at 50% 50%)',
              duration: 0.55,
              stagger: 0.07,
              ease: 'power3.in',
            },
            at,
          )
            .to(
              borders,
              {
                clipPath: 'circle(0% at 50% 50%)',
                duration: 0.55,
                stagger: 0.07,
                ease: 'power3.in',
              },
              at + 0.06,
            )
            .to(
              images,
              {
                autoAlpha: 0,
                scale: 0.85,
                filter: 'brightness(1.4)',
                duration: 0.4,
                stagger: 0.07,
                ease: 'power2.in',
              },
              at + 0.05,
            )
        },
        in(tl, label = 'swap') {
          tl.set(frames, { clipPath: 'circle(0% at 50% 50%)' }, label)
            .set(borders, { clipPath: 'circle(0% at 50% 50%)' }, label)
            .set(
              images,
              {
                transition: 'none',
                autoAlpha: 0,
                scale: 1.25,
                filter: 'brightness(1.5)',
              },
              label,
            )
            .to(
              frames,
              {
                clipPath: 'circle(140% at 50% 50%)',
                duration: 0.95,
                stagger: 0.1,
                ease: 'power3.out',
              },
              label,
            )
            .to(
              borders,
              {
                clipPath: 'circle(140% at 50% 50%)',
                duration: 0.95,
                stagger: 0.1,
                ease: 'power3.out',
              },
              `${label}+=0.08`,
            )
            .to(
              images,
              {
                autoAlpha: 1,
                scale: 1,
                filter: 'brightness(1)',
                duration: 1,
                stagger: 0.1,
                ease: 'power3.out',
              },
              label,
            )
        },
      },
    ]

    // Left col: masked text slide (unchanged).
    // Right col: pick animation by destination slide index.
    ctx.add('goTo', (next) => {
      if (busy || next === index) return
      busy = true

      const right = rightAnims[next % rightAnims.length]

      const tl = gsap.timeline({
        onComplete: () => {
          busy = false
          gsap.set([...images, ...frames], {
            clearProps: 'clipPath,transform,transition,filter,scale,xPercent',
          })
          // Borders: only clear clip — keep layout offset intact
          gsap.set(borders, { clearProps: 'clipPath' })
        },
      })

      // LEFT — masked exit
      tl.to(
        lines,
        { yPercent: -110, duration: 0.5, stagger: 0.06, ease: 'power3.in' },
        0,
      ).to(body, { autoAlpha: 0, y: -12, duration: 0.35, ease: 'power2.in' }, 0.08)

      right.out(tl, 0)

      tl.addLabel('swap', 0.72).add(() => {
        const slides = slidesRef.current
        writeSlideContent(refs, slides[next])
        writeSlideImages(images, slides[next])
        index = next
      }, 'swap')

      // LEFT — masked entrance
      tl.set(
        lines,
        { yPercent: 110, rotate: 3, transformOrigin: '0% 100%' },
        'swap',
      )
        .set(body, { autoAlpha: 0, y: 18 }, 'swap')
        .to(
          lines,
          {
            yPercent: 0,
            rotate: 0,
            duration: 0.85,
            stagger: 0.08,
            ease: 'expo.out',
          },
          'swap',
        )
        .to(
          body,
          { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' },
          'swap+=0.22',
        )

      right.in(tl, 'swap')
    })

    ctx.add(() => {
      // Soft fade/rise only — no x/scale on shot shells (preserves gaps)
      gsap.from(shells, {
        autoAlpha: 0,
        y: 24,
        duration: 0.9,
        stagger: 0.08,
        ease: 'power3.out',
        delay: 0.2,
      })

      gsap.from(lines, {
        yPercent: 110,
        rotate: 2,
        duration: 0.9,
        stagger: 0.07,
        ease: 'expo.out',
        delay: 0.18,
      })

      gsap.from(body, {
        autoAlpha: 0,
        y: 18,
        duration: 0.7,
        ease: 'power3.out',
        delay: 0.45,
      })

      // Gentle float that won't eat into neighboring card gaps
      shotEls.forEach((shot, i) => {
        floatTweens.push(
          gsap.to(shot, {
            y: i % 2 === 0 ? -5 : 5,
            duration: 3.4 + i * 0.4,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: 1 + i * 0.25,
          }),
        )
      })
    })

    const start = () => {
      if (timer) return
      timer = window.setInterval(() => {
        const len = slidesRef.current.length
        if (!len) return
        ctx.goTo((index + 1) % len)
      }, 5600)
    }
    const stop = () => {
      if (timer) window.clearInterval(timer)
      timer = undefined
    }

    const onVisibility = () => {
      if (document.hidden) {
        stop()
        floatTweens.forEach((tween) => tween.pause())
      } else {
        start()
        floatTweens.forEach((tween) => tween.resume())
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    start()

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
      ctx.revert()
      gsap.set([...lines, body, ...images, ...shells, ...shotEls], { clearProps: 'all' })
    }
  }, [serviceSlides.length])

  const first = serviceSlides[0]
  if (!first || !primaryCta || !secondaryCta) return null

  return (
    <section
      ref={sectionRef}
      className="home-hero"
      id="home"
      aria-labelledby="home-hero-heading"
    >
      <ParticlesBackground id="home-hero-particles" />
      <div className="home-hero__inner">
        <div className="home-hero__copy">
          <div className="home-hero__copy-top">
            <p className="home-hero__eyebrow">
              <span className="home-hero__eyebrow-line" aria-hidden="true" />
              <span className="home-hero__mask">
                <span ref={eyebrowRef} className="home-hero__line">
                  {first.eyebrow}
                </span>
              </span>
            </p>

            <h1 id="home-hero-heading" className="home-hero__title">
              <span className="home-hero__mask">
                <span ref={titleInkRef} className="home-hero__title-ink home-hero__line">
                  {first.titleInk}
                </span>
              </span>
              <span className="home-hero__mask">
                <span ref={accentLineRef} className="home-hero__line">
                  <span ref={titleAccentRef} className="home-hero__title-accent">
                    {first.titleAccent}
                  </span>
                </span>
              </span>
            </h1>

            <p className="home-hero__text">
              <span ref={textRef} className="home-hero__text-inner">
                {first.text}
              </span>
            </p>
          </div>

          <div className="home-hero__actions">
            <span className="home-hero__mask home-hero__mask--btn">
              <span className="home-hero__btn-line home-hero__line">
                <a
                  className="home-hero__btn home-hero__btn--primary"
                  href={primaryCta.href}
                >
                  <span>{primaryCta.label}</span>
                  <span className="home-hero__btn-icon" aria-hidden="true">
                    <span className="home-hero__btn-arrow">→</span>
                  </span>
                </a>
              </span>
            </span>

            <span className="home-hero__mask home-hero__mask--btn">
              <span className="home-hero__btn-line home-hero__line">
                <a
                  className="home-hero__btn home-hero__btn--light"
                  href={secondaryCta.href}
                >
                  <span>{secondaryCta.label}</span>
                  <span className="home-hero__btn-icon" aria-hidden="true">
                    <AppIcon icon="lucide:layers" size={12} strokeWidth={2.2} />
                  </span>
                </a>
              </span>
            </span>
          </div>
        </div>

        <div className="home-hero__media">
          {first.images.map((image, i) => (
            <figure
              key={`hero-shot-${i + 1}`}
              className={`home-hero__shot home-hero__shot--${i + 1}`}
            >
              <span className="home-hero__shot-border" aria-hidden="true" />
              <div className="home-hero__shot-frame">
                <img
                  className="home-hero__image"
                  src={resolveMediaUrl(image.src)}
                  alt={image.alt}
                />
                <span className="home-hero__veil" aria-hidden="true" />
              </div>
            </figure>
          ))}
        </div>
      </div>

      <div className="home-hero__highlights-shell">
        <div className="home-hero__highlights-track">
          <ul className="home-hero__highlights" aria-label="Key benefits">
            {highlights.map(({ icon, title, subtitle }) => (
              <li key={title} className="home-hero__highlight">
                <span className="home-hero__highlight-icon" aria-hidden="true">
                  <AppIcon icon={icon} size={28} strokeWidth={1.7} />
                </span>
                <span className="home-hero__highlight-copy">
                  <span className="home-hero__highlight-title">{title}</span>
                  <span className="home-hero__highlight-subtitle">{subtitle}</span>
                </span>
              </li>
            ))}
          </ul>
          {/* Duplicate set for seamless small-screen marquee */}
          <ul className="home-hero__highlights home-hero__highlights--clone" aria-hidden="true">
            {highlights.map(({ icon, title, subtitle }) => (
              <li key={`clone-${title}`} className="home-hero__highlight">
                <span className="home-hero__highlight-icon">
                  <AppIcon icon={icon} size={28} strokeWidth={1.7} />
                </span>
                <span className="home-hero__highlight-copy">
                  <span className="home-hero__highlight-title">{title}</span>
                  <span className="home-hero__highlight-subtitle">{subtitle}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
