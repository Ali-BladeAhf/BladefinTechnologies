'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import AppIcon from '../components/AppIcon'
import ParticlesBackground, {
  AppParticlesProvider,
} from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/LegalPage.css'
import '../styles/FAQPage.css'

/** Iconify icons per FAQ section id. */
const FAQ_ICONS = {
  'what-does-bladefin-do': 'lucide:briefcase-business',
  'consult-or-implement': 'lucide:layers',
  'platforms-and-technologies': 'lucide:layout-grid',
  'microsoft-salesforce-partner': 'lucide:badge-check',
  'location-and-delivery': 'lucide:map-pinned',
  'us-enterprises': 'lucide:building-2',
  pricing: 'lucide:circle-dollar-sign',
  'stalled-project': 'lucide:refresh-cw',
  'post-golive-support': 'lucide:headset',
  'get-started': 'lucide:rocket',
}

/** Builds the FAQPage JSON-LD structured data object from the FAQ document. */
function buildJsonLd(doc) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: doc.sections.map((s) => ({
      '@type': 'Question',
      name: s.heading,
      acceptedAnswer: {
        '@type': 'Answer',
        text: s.body
          .filter((b) => b.type === 'paragraph')
          .map((b) => b.text)
          .join(' '),
      },
    })),
  }
}

function FaqItem({ item, isOpen, onToggle }) {
  const answerId = `faq-answer-${item.id}`
  const topicIcon = FAQ_ICONS[item.id] ?? 'lucide:circle-help'

  return (
    <div className={`faq-item${isOpen ? ' faq-item--open' : ''}`}>
      <button
        type="button"
        className="faq-item__trigger"
        aria-expanded={isOpen}
        aria-controls={answerId}
        onClick={() => onToggle(item.id)}
      >
        <span className="faq-item__topic-icon" aria-hidden="true">
          <AppIcon icon={topicIcon} size={16} strokeWidth={2.2} />
        </span>
        <span className="faq-item__question">{item.heading}</span>
        <span className="faq-item__toggle" aria-hidden="true">
          <AppIcon
            icon={isOpen ? 'lucide:minus' : 'lucide:plus'}
            size={16}
            strokeWidth={2.5}
          />
        </span>
      </button>

      <div
        id={answerId}
        className="faq-item__answer"
        role="region"
        aria-hidden={!isOpen}
      >
        <div className="faq-item__answer-inner">
          {item.body.map((block, i) =>
            block.type === 'paragraph' ? (
              <p key={i} className="faq-item__paragraph">
                {block.text}
              </p>
            ) : null
          )}
        </div>
      </div>
    </div>
  )
}

export default function FAQ() {
  const faq = useAppSelector(selectContentData('legal-faq'))
  const sections = faq?.sections || []

  // Single-open accordion: first item open by default
  const [openId, setOpenId] = useState(null)
  const [twoCol, setTwoCol] = useState(false)

  useEffect(() => {
    if (sections[0]?.id) {
      setOpenId((prev) => prev ?? sections[0].id)
    }
  }, [sections])

  const toggle = useCallback((id) => {
    setOpenId((prev) => (prev === id ? null : id))
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 720px)')
    const sync = () => setTwoCol(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Independent columns on tablet/desktop so an open answer never leaves a gap beside it
  const columns = useMemo(() => {
    const left = []
    const right = []
    sections.forEach((item, index) => {
      ;(index % 2 === 0 ? left : right).push(item)
    })
    return [left, right]
  }, [sections])

  useEffect(() => {
    const prev = document.title
    document.title = 'Frequently Asked Questions — Bladefin Technologies'

    let metaEl = document.querySelector('meta[name="description"]')
    const prevDesc = metaEl?.getAttribute('content') ?? null
    if (!metaEl) {
      metaEl = document.createElement('meta')
      metaEl.setAttribute('name', 'description')
      document.head.appendChild(metaEl)
    }
    metaEl.setAttribute(
      'content',
      'Get answers to common questions about Bladefin Technologies, our services, delivery model and how to get started.'
    )

    return () => {
      document.title = prev
      if (metaEl && prevDesc !== null) metaEl.setAttribute('content', prevDesc)
    }
  }, [])

  useEffect(() => {
    if (!faq) return undefined
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = 'faq-jsonld'
    script.textContent = JSON.stringify(buildJsonLd(faq))
    document.head.appendChild(script)
    return () => document.getElementById('faq-jsonld')?.remove()
  }, [faq])

  if (!faq) {
    return <div style={{ minHeight: '100vh' }} aria-busy="true" />
  }

  return (
    <AppParticlesProvider>
      <div className="home-page faq-wrapper">
        <Navbar />

        <main className="faq-main" id="main-content" tabIndex={-1}>
          <header className="legal-hero faq-hero">
            <ParticlesBackground id="faq-hero-particles" />

            <div className="legal-hero__inner">
              <p className="legal-hero__eyebrow">Support</p>
              <h1 className="legal-hero__title">Frequently Asked Questions</h1>
            </div>
          </header>

          <div className="faq-body">
            <div className={`faq-list${twoCol ? ' faq-list--two-col' : ''}`}>
              {twoCol
                ? columns.map((col, colIndex) => (
                    <div key={colIndex} className="faq-list__col">
                      {col.map((item) => (
                        <FaqItem
                          key={item.id}
                          item={item}
                          isOpen={openId === item.id}
                          onToggle={toggle}
                        />
                      ))}
                    </div>
                  ))
                : faq.sections.map((item) => (
                    <FaqItem
                      key={item.id}
                      item={item}
                      isOpen={openId === item.id}
                      onToggle={toggle}
                    />
                  ))}
            </div>
          </div>
        </main>
      </div>
    </AppParticlesProvider>
  )
}
