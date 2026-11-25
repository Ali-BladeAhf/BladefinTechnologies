'use client'

import { useEffect, useState } from 'react'
import LegalPage from '../components/LegalPage'
import { getCookieRegistry } from '../consent/cookieRegistry'
import { useConsent } from '../consent/useConsent'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/CookieTable.css'

/** Map internal party values to readable labels. */
const PARTY_LABEL = { first: 'First-party', third: 'Third-party' }
/** Map category ids to readable labels. */
const CATEGORY_LABEL = { essential: 'Essential', analytics: 'Analytics', marketing: 'Marketing' }

function CookieChoicesSection() {
  const { openPreferences } = useConsent()
  const [registry, setRegistry] = useState([])

  useEffect(() => {
    getCookieRegistry().then(setRegistry)
  }, [])

  return (
    <section className="cookie-choices" aria-labelledby="cookie-choices-heading">
      <h2 id="cookie-choices-heading" className="legal-page__section-heading">
        Your cookie choices
      </h2>

      <p className="legal-page__paragraph">
        When you first visit this site, a banner appears at the bottom of the page offering you
        three choices: <strong>Accept all</strong>, <strong>Reject non-essential</strong>, or{' '}
        <strong>Manage preferences</strong>. Non-essential cookies are off by default until you
        choose to accept them.
      </p>

      <p className="legal-page__paragraph">
        You can change your choice at any time by clicking{' '}
        <button
          type="button"
          className="legal-page__inline-btn"
          onClick={openPreferences}
        >
          Cookie settings
        </button>{' '}
        in the footer of any page.
      </p>

      <p className="legal-page__paragraph">
        If your browser sends a{' '}
        <a
          href="https://globalprivacycontrol.org/"
          className="legal-page__email-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          Global Privacy Control
        </a>{' '}
        signal, we honor it automatically — analytics cookies will be set to off, and you will
        see a note in the preferences dialog confirming this.
      </p>

      {registry.length > 0 && (
        <>
          <h3 className="cookie-list__subheading">Cookies in use</h3>
          <ul className="cookie-list">
            {registry.map((entry) => (
              <li key={entry.id} className="cookie-list__item">
                <div className="cookie-list__top">
                  <code className="cookie-list__name">{entry.name}</code>
                  <span
                    className={`cookie-list__badge cookie-list__badge--${entry.category}`}
                  >
                    {CATEGORY_LABEL[entry.category] ?? entry.category}
                  </span>
                </div>
                <p className="cookie-list__purpose">{entry.purpose}</p>
                <p className="cookie-list__meta">
                  <span>{entry.provider}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{PARTY_LABEL[entry.party] ?? entry.party}</span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default function Cookies() {
  const cookiesDoc = useAppSelector(selectContentData('legal-cookies'))
  if (!cookiesDoc) {
    return <div style={{ minHeight: '100vh' }} aria-busy="true" />
  }
  return <LegalPage doc={cookiesDoc} extraContent={<CookieChoicesSection />} />
}
