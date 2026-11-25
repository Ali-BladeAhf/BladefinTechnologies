'use client'

import { useCallback, useEffect, useMemo } from 'react'
import { useLenis } from 'lenis/react'
import Navbar from './Navbar'
import ParticlesBackground, {
  AppParticlesProvider,
} from './ParticlesBackground'
import { LENIS_DURATION } from '../lib/motion'
import '../styles/LegalPage.css'

/**
 * Splits plain text and wraps email addresses in real mailto links.
 * Avoids dangerouslySetInnerHTML while still rendering live links.
 *
 * @param {string} text
 * @returns {React.ReactNode[]}
 */
function renderText(text) {
  const parts = text.split(/([\w.+\-]+@[\w\-]+\.[\w.]+)/g)
  return parts.map((part, i) =>
    /^[\w.+\-]+@[\w\-]+\.[\w.]+$/.test(part) ? (
      <a key={i} href={`mailto:${part}`} className="legal-page__email-link">
        {part}
      </a>
    ) : (
      part
    )
  )
}

/**
 * Renders a single content block (paragraph or list).
 * @param {{ type: string, text?: string, items?: string[] }} block
 * @param {number} index
 */
function renderBlock(block, index) {
  if (block.type === 'paragraph') {
    return (
      <p key={index} className="legal-page__paragraph">
        {renderText(block.text)}
      </p>
    )
  }
  if (block.type === 'list') {
    return (
      <ul key={index} className="legal-page__list">
        {block.items.map((item, j) => (
          <li key={j} className="legal-page__list-item">
            <span className="legal-page__bullet" aria-hidden="true" />
            <span className="legal-page__list-text">{renderText(item)}</span>
          </li>
        ))}
      </ul>
    )
  }
  return null
}

/**
 * Renders a single document section (heading + body blocks).
 * @param {{ id: string, heading: string, body: Array<{ type: string, text?: string, items?: string[] }> }} section
 * @param {number} headingIndex 1-based index among headed sections (0 = intro)
 */
function renderSection(section, headingIndex) {
  return (
    <section
      key={section.id}
      id={section.id}
      className={`legal-page__section${section.heading ? '' : ' legal-page__section--intro'}`}
      aria-labelledby={section.heading ? `sec-${section.id}` : undefined}
    >
      {section.heading && (
        <h2 id={`sec-${section.id}`} className="legal-page__section-heading">
          <span className="legal-page__section-num" aria-hidden="true">
            {headingIndex}
          </span>
          <span className="legal-page__section-title">{section.heading}</span>
        </h2>
      )}
      {section.body.map(renderBlock)}
    </section>
  )
}

/**
 * Shared template for Privacy, Terms and Cookie Notice pages.
 *
 * @param {{
 *   doc: { slug?: string, title: string, sections?: Array<object>, metaDescription?: string },
 *   extraContent?: React.ReactNode,
 * }} props
 */
export default function LegalPage({ doc, extraContent }) {
  const tocSections = useMemo(
    () => doc.sections.filter((s) => Boolean(s.heading)),
    [doc.sections]
  )
  const lenis = useLenis()

  useEffect(() => {
    const prevTitle = document.title
    document.title = `${doc.title} — Bladefin Technologies`

    // Meta description
    let metaEl = document.querySelector('meta[name="description"]')
    const prevDesc = metaEl ? metaEl.getAttribute('content') : null
    if (doc.metaDescription) {
      if (!metaEl) {
        metaEl = document.createElement('meta')
        metaEl.setAttribute('name', 'description')
        document.head.appendChild(metaEl)
      }
      metaEl.setAttribute('content', doc.metaDescription)
    }

    // robots: index, follow for legal pages
    let robotsEl = document.querySelector('meta[name="robots"]')
    if (!robotsEl) {
      robotsEl = document.createElement('meta')
      robotsEl.setAttribute('name', 'robots')
      document.head.appendChild(robotsEl)
    }
    robotsEl.setAttribute('content', 'index, follow')

    return () => {
      document.title = prevTitle
      if (metaEl && prevDesc !== null) metaEl.setAttribute('content', prevDesc)
    }
  }, [doc.title, doc.metaDescription])

  /** Page/browser scroll only — no nested article scroller. */
  const scrollToSection = useCallback(
    (id) => {
      const el = document.getElementById(id)
      if (!el) return

      if (lenis) {
        lenis.scrollTo(el, {
          offset: -24,
          duration: LENIS_DURATION,
        })
      } else {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }

      window.history.replaceState(null, '', `#${id}`)
    },
    [lenis]
  )

  const handleTocClick = useCallback(
    (event, id) => {
      event.preventDefault()
      scrollToSection(id)
    },
    [scrollToSection]
  )

  // Honor deep links like /privacy#your-rights (also /terms and /cookies)
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '')
    if (!hash) return undefined

    const timer = window.setTimeout(() => {
      scrollToSection(hash)
    }, 120)

    return () => window.clearTimeout(timer)
    // Only when the document changes — avoid re-scrolling when Lenis becomes ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.slug])

  return (
    <AppParticlesProvider>
      <div className="home-page legal-wrapper">
        <Navbar />

        <main className="legal-main" id="main-content" tabIndex={-1}>
          {/* ── Hero ───────────────────────────────────────────────────── */}
          <header className="legal-hero">
            <ParticlesBackground id={`legal-hero-particles-${doc.slug}`} />

            <div className="legal-hero__inner">
              <p className="legal-hero__eyebrow">Legal</p>
              <h1 className="legal-hero__title">{doc.title}</h1>
              {doc.effectiveDate && (
                <p className="legal-hero__date">
                  Effective date:{' '}
                  <time dateTime={doc.version}>{doc.effectiveDate}</time>
                </p>
              )}
            </div>
          </header>

          {/* ── Body ───────────────────────────────────────────────────── */}
          <div className="legal-body">
            {/* Sidebar table of contents */}
            {tocSections.length > 0 && (
              <nav className="legal-toc" aria-label="Table of contents">
                <p className="legal-toc__heading">Contents</p>
                <ol className="legal-toc__list">
                  {tocSections.map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        className="legal-toc__link"
                        onClick={(e) => handleTocClick(e, s.id)}
                      >
                        {s.heading}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* Main article */}
            <article className="legal-article">
              {(() => {
                let headingIndex = 0
                return doc.sections.map((section) => {
                  const hIndex = section.heading ? ++headingIndex : 0
                  return renderSection(section, hIndex)
                })
              })()}
              {extraContent}
            </article>
          </div>
        </main>
      </div>
    </AppParticlesProvider>
  )
}
