'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLenis } from 'lenis/react'
import AppIcon from './AppIcon'
import StairsIcon from './StairsIcon'
import logoFallback from '../assets/bladefin-logo.png'
import { assetSrc } from '../lib/asset'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { resolveServiceIcon } from '../lib/serviceIcons'
import { useAppSelector } from '../store/hooks'
import {
  selectSiteLogo,
  selectSiteName,
  selectSiteSocialLinks,
} from '../store/slices/siteSettingsSlice'
import '../styles/Navbar.css'

/** Mega-menu hover only — sticky/loader run on all breakpoints. */
const MEGA_DESKTOP_MIN = 901

const links = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/#services', mega: true },
  { label: 'Industries', to: '/industries' },
  { label: 'Our Work', to: '/work' },
  { label: 'Careers', to: '/careers' },
  { label: 'Contact', to: '/contact' },
]

function isMegaDesktop() {
  return typeof window !== 'undefined' && window.innerWidth >= MEGA_DESKTOP_MIN
}

function normalizePath(value) {
  if (!value) return ''
  const path = String(value).split('#')[0].split('?')[0]
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1)
  return path
}

function isCurrentPath(pathname, path) {
  const current = normalizePath(pathname)
  const target = normalizePath(path)
  if (!current || !target) return false
  return current === target || current.startsWith(`${target}/`)
}

export default function Navbar() {
  const serviceCatalog = useAppSelector((s) => s.services.items)
  const siteName = useAppSelector(selectSiteName)
  const siteLogo = useAppSelector(selectSiteLogo)
  const socialLinks = useAppSelector(selectSiteSocialLinks)
  const logoSrc =
    resolveMediaUrl(siteLogo) || assetSrc(logoFallback)
  const serviceLinks = serviceCatalog.map((service) => ({
    id: service.id,
    path: service.path,
    title: service.title,
    icon: resolveServiceIcon(service.slug, service.icon),
  }))
  const compactSocial = socialLinks.length > 1
  const [menuOpen, setMenuOpen] = useState(false)
  const [servicesOpen, setServicesOpen] = useState(false)
  /** Visible at top + when scrolling up; hides while scrolling down. */
  const [navVisible, setNavVisible] = useState(true)
  const [awayFromTop, setAwayFromTop] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  /** True only after scroll passes the page hero height. */
  const [pastHero, setPastHero] = useState(false)
  const [progressTop, setProgressTop] = useState(0)
  const lastScrollY = useRef(0)
  const heroBottomRef = useRef(0)
  const shellRef = useRef(null)
  const megaId = useId()
  const servicesRef = useRef(null)
  const closeServicesTimer = useRef(null)
  const pathname = usePathname()
  const lenis = useLenis()
  const servicesActive = pathname.startsWith('/services/')

  const measureHeroBottom = useCallback(() => {
    const hero = document.querySelector(
      [
        '.home-hero',
        '.about-hero',
        '.service-hero',
        '.work-hero',
        '.careers-hero',
        '.contact-hero',
        '.industries-hero',
        '.legal-hero',
        '.faq-hero',
        'main > header',
        'main > section',
        '.home-page > section',
      ].join(', ')
    )

    if (!(hero instanceof HTMLElement)) {
      heroBottomRef.current = Math.round(window.innerHeight * 0.85)
      return heroBottomRef.current
    }

    const y = typeof lenis?.scroll === 'number' ? lenis.scroll : window.scrollY
    heroBottomRef.current = Math.round(
      hero.getBoundingClientRect().bottom + y
    )
    return heroBottomRef.current
  }, [lenis])

  const syncProgressTop = useCallback(() => {
    const shell = shellRef.current
    const barH = 3
    if (!shell || !navVisible) {
      setProgressTop(0)
      return
    }
    setProgressTop(Math.max(0, shell.offsetHeight - barH))
  }, [navVisible])

  useEffect(() => {
    lastScrollY.current = 0
    setNavVisible(true)
    setAwayFromTop(false)
    setScrollProgress(0)
    setPastHero(false)
    // Remeasure after route paint
    const id = window.requestAnimationFrame(() => measureHeroBottom())
    return () => window.cancelAnimationFrame(id)
  }, [pathname, measureHeroBottom])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < MEGA_DESKTOP_MIN) {
        setServicesOpen(false)
      }
      if (window.innerWidth > 900) {
        setMenuOpen(false)
      }
      measureHeroBottom()
      syncProgressTop()
    }

    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [syncProgressTop, measureHeroBottom])

  useEffect(() => {
    syncProgressTop()
  }, [syncProgressTop, pathname, menuOpen])

  // All breakpoints: scroll-up show / scroll-down hide + progress loader
  useEffect(() => {
    const TOP_SHOW = 24
    const DELTA = 6

    const getScrollY = () =>
      typeof lenis?.scroll === 'number' ? lenis.scroll : window.scrollY

    const getProgress = (y) => {
      const doc = document.documentElement
      const max = Math.max(0, doc.scrollHeight - window.innerHeight)
      if (max <= 0) return 0
      return Math.min(1, Math.max(0, y / max))
    }

    const update = () => {
      const y = getScrollY()
      const prev = lastScrollY.current
      const goingUp = y < prev - DELTA
      const goingDown = y > prev + DELTA
      const heroBottom = heroBottomRef.current || measureHeroBottom()

      setAwayFromTop(y > TOP_SHOW)
      setScrollProgress(getProgress(y))
      // Show loader only once the hero section has been scrolled past
      setPastHero(y >= heroBottom - 8)

      if (y <= TOP_SHOW || menuOpen) {
        setNavVisible(true)
      } else if (goingUp) {
        setNavVisible(true)
      } else if (goingDown) {
        setNavVisible(false)
        setServicesOpen(false)
      }

      lastScrollY.current = y
    }

    measureHeroBottom()
    update()

    if (lenis) {
      lenis.on('scroll', update)
      return () => lenis.off('scroll', update)
    }

    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [lenis, pathname, menuOpen, measureHeroBottom])

  const clearServicesCloseTimer = () => {
    if (closeServicesTimer.current) {
      window.clearTimeout(closeServicesTimer.current)
      closeServicesTimer.current = null
    }
  }

  const openServicesMenu = () => {
    if (!isMegaDesktop()) return
    clearServicesCloseTimer()
    setServicesOpen(true)
  }

  const closeServicesMenu = () => {
    clearServicesCloseTimer()
    setServicesOpen(false)
  }

  const scheduleCloseServicesMenu = () => {
    if (!isMegaDesktop()) return
    clearServicesCloseTimer()
    closeServicesTimer.current = window.setTimeout(() => {
      setServicesOpen(false)
      closeServicesTimer.current = null
    }, 160)
  }

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    if (!servicesOpen) return undefined

    const onPointerDown = (event) => {
      if (!servicesRef.current?.contains(event.target)) {
        clearServicesCloseTimer()
        setServicesOpen(false)
      }
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        clearServicesCloseTimer()
        setServicesOpen(false)
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [servicesOpen])

  useEffect(
    () => () => {
      clearServicesCloseTimer()
    },
    [],
  )

  const closeMenu = () => {
    closeServicesMenu()
    setMenuOpen(false)
  }

  const shellClass = [
    'navbar-shell',
    menuOpen ? 'is-open' : '',
    navVisible || menuOpen ? 'is-nav-visible' : 'is-nav-hidden',
    awayFromTop ? 'is-away-from-top' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <header ref={shellRef} className={shellClass}>
      {/*
        Loader lives in the same stacking context as the mega menu so it can
        sit above the bar and behind the Services panel — never hide it on hover.
      */}
      <div
        className={[
          'navbar__scroll-progress',
          navVisible || menuOpen ? 'is-on-nav' : 'is-pinned-top',
          pastHero ? 'is-scrolling' : '',
          /* Hide only for the mobile drawer — keep visible while Services mega is open */
          menuOpen ? 'is-menu-open' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        role="progressbar"
        aria-label="Page scroll progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(scrollProgress * 100)}
        aria-hidden={menuOpen || !pastHero}
        style={{ top: progressTop }}
      >
        <div
          className="navbar__scroll-progress-bar"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/*
        Brand + toggle sit in the sliding bar. Backdrop + drawer are siblings
        (not nested under filtered surfaces) so position:fixed stays viewport-rooted.
      */}
      <div className="navbar">
          <Link
            className="navbar__brand"
            href="/"
            onClick={closeMenu}
            onMouseEnter={closeServicesMenu}
          >
            <img className="navbar__logo" src={logoSrc} alt="" />
            <span className="navbar__brand-text">
              <span className="navbar__brand-name">{siteName}</span>
              <span className="navbar__brand-tag">Built to last, not just to ship</span>
            </span>
          </Link>

          <button
            type="button"
            className="navbar__toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <AppIcon icon="lucide:x" size={16} strokeWidth={2.25} />
            ) : (
              <StairsIcon size={16} />
            )}
          </button>

          {/* Desktop: display:contents → grid items. Mobile: fixed full-height drawer. */}
          <div
            id="primary-nav"
            className={`navbar__menu${menuOpen ? ' is-open' : ''}`}
          >
            <div className="navbar__drawer-head">
              <span className="navbar__drawer-title">Menu</span>
              <button
                type="button"
                className="navbar__drawer-close"
                aria-label="Close menu"
                onClick={closeMenu}
              >
                <AppIcon icon="lucide:x" size={16} strokeWidth={2.25} />
              </button>
            </div>

            <nav className="navbar__links" aria-label="Primary">
              {links.map((link) => {
                if (link.mega) {
                  return (
                    <div
                      key={link.to}
                      ref={servicesRef}
                      className={`navbar__item navbar__item--mega${servicesOpen ? ' is-open' : ''}`}
                      onMouseEnter={openServicesMenu}
                      onMouseLeave={scheduleCloseServicesMenu}
                    >
                      <button
                        type="button"
                        className={`navbar__mega-trigger${servicesOpen || servicesActive ? ' is-active' : ''}`}
                        aria-expanded={servicesOpen}
                        aria-controls={megaId}
                        onClick={() => {
                          clearServicesCloseTimer()
                          setServicesOpen((open) => !open)
                        }}
                      >
                        <span>{link.label}</span>
                        <AppIcon
                          icon="lucide:chevron-down"
                          className="navbar__mega-caret"
                          size={14}
                          strokeWidth={2.25}
                        />
                      </button>

                      <div
                        id={megaId}
                        className={`navbar__mega${servicesOpen ? ' is-open' : ''}`}
                        hidden={!servicesOpen}
                        onMouseEnter={openServicesMenu}
                        onMouseLeave={scheduleCloseServicesMenu}
                      >
                        <div className="navbar__mega-panel">
                          <div className="navbar__mega-head">
                            <p className="navbar__mega-eyebrow">Our Services</p>
                            <p className="navbar__mega-lead">
                              Six practice areas spanning Microsoft, Salesforce, cloud, and AI.
                            </p>
                          </div>

                          <ul className="navbar__mega-grid">
                            {serviceLinks.map(({ id, path, icon, title }) => {
                              const isActive = isCurrentPath(pathname, path)
                              return (
                                <li key={id}>
                                  <Link
                                    className={`navbar__mega-card${isActive ? ' is-active' : ''}`}
                                    href={path}
                                    aria-current={isActive ? 'page' : undefined}
                                    onClick={closeMenu}
                                  >
                                    <span className="navbar__mega-icon" aria-hidden="true">
                                      <AppIcon
                                        icon={icon}
                                        size={16}
                                        strokeWidth={1.6}
                                        className="navbar__mega-glyph"
                                      />
                                    </span>
                                    <span className="navbar__mega-title">{title}</span>
                                  </Link>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )
                }

                if (link.to.includes('#')) {
                  return (
                    <a
                      key={link.to}
                      href={link.to}
                      onClick={closeMenu}
                      onMouseEnter={closeServicesMenu}
                    >
                      {link.label}
                    </a>
                  )
                }

                return (
                  <Link
                    key={link.to}
                    href={link.to}
                    className={
                      (link.to === '/' ? pathname === '/' : pathname.startsWith(link.to))
                        ? 'is-active'
                        : undefined
                    }
                    onClick={closeMenu}
                    onMouseEnter={closeServicesMenu}
                  >
                    {link.label}
                  </Link>
                )
              })}
            </nav>

            {socialLinks.length > 0 ? (
              <div className="navbar__socials">
                {socialLinks.map((item) => (
                  <a
                    key={`${item.platform}-${item.url}`}
                    className={`navbar__cta${compactSocial ? ' navbar__cta--icon' : ''}`}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Follow on ${item.label}`}
                    onClick={closeMenu}
                    onMouseEnter={closeServicesMenu}
                  >
                    {!compactSocial ? (
                      <span className="navbar__cta-text">
                        Follow on {item.label}
                      </span>
                    ) : null}
                    <span className="navbar__cta-icon" aria-hidden="true">
                      <span className="navbar__cta-glyph navbar__cta-glyph--default">
                        <AppIcon icon={item.icon} size={12} />
                      </span>
                      <span className="navbar__cta-glyph navbar__cta-glyph--hover">
                        <AppIcon
                          icon={item.hoverIcon || item.icon}
                          size={16}
                        />
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className={`navbar__backdrop${menuOpen ? ' is-open' : ''}`}
            aria-label="Close menu"
            tabIndex={menuOpen ? 0 : -1}
            onClick={closeMenu}
          />
      </div>
    </header>
  )
}
