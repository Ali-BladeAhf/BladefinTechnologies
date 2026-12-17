'use client'

import { useState } from 'react'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import { selectConsultationSection } from '../store/slices/home/consultationSlice'
import { useToast } from './toast/ToastProvider'
import { isValidEmail, toastIfInvalid } from '../lib/formToast'
import { canSubmitForm } from '../lib/clientSubmitGuard'
import publicAxios from '../store/api/publicAxios'
import '../styles/ConsultationCTA.css'

export default function ConsultationCTA() {
  const location = useAppSelector(selectContentData('location')) || {}
  const section = useAppSelector(selectConsultationSection)
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!section) return null

  const image = section.image || {}

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const throttle = canSubmitForm('consultation-cta')
    if (!throttle.ok) {
      toast.error(throttle.message, 'Please wait')
      return
    }

    const value = email.trim()
    const ok = toastIfInvalid(toast, [
      { ok: Boolean(value), message: 'Email is required.' },
      {
        ok: !value || isValidEmail(value),
        message: 'Please enter a valid email address.',
      },
    ])
    if (!ok) return

    setSubmitting(true)
    try {
      const { data } = await publicAxios.post('/leads', {
        name: value.split('@')[0] || 'Consultation request',
        email: value,
        message: 'Consultation request from homepage CTA.',
        source: 'consultation',
        page: '/',
      })
      setEmail('')
      toast.success(
        data?.message || 'Thanks — we will be in touch shortly.',
        'Request sent',
      )
    } catch (err) {
      toast.error(
        err.message ||
          'We could not send your request. Please try again or email hr@bladefintechnologies.com.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      className="consult-cta"
      id="contact"
      aria-labelledby="consult-cta-heading"
    >
      <div className="consult-cta__shell">
        <div className="consult-cta__panel">
          <img
            className="consult-cta__image"
            src={resolveMediaUrl(image.src)}
            alt={image.alt || ''}
            loading="lazy"
          />
          <span className="consult-cta__shade" aria-hidden="true" />

          <div className="consult-cta__copy">
            <h2 id="consult-cta-heading" className="consult-cta__title">
              {section.title}
            </h2>
            <p className="consult-cta__text">{section.text}</p>
            <p className="consult-cta__meta">{location.meta || ''}</p>
          </div>
        </div>

        <aside className="consult-cta__card">
          <span className="consult-cta__badge">{section.badge}</span>
          <h3 className="consult-cta__card-title">{section.cardTitle}</h3>
          <p className="consult-cta__card-text">{section.cardText}</p>

          <form className="consult-cta__form" onSubmit={handleSubmit} noValidate>
            <div className={`consult-cta__field${email ? ' is-filled' : ''}`}>
              <input
                id="consult-email"
                className="consult-cta__input"
                type="email"
                name="email"
                autoComplete="email"
                placeholder={section.emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={submitting}
                required
              />
              <label className="consult-cta__label" htmlFor="consult-email">
                {section.emailLabel}
              </label>
            </div>
            <button
              className="consult-cta__submit"
              type="submit"
              disabled={submitting}
            >
              <span>{submitting ? 'Sending…' : section.submitLabel}</span>
              <span className="consult-cta__submit-icon" aria-hidden="true">
                <span className="consult-cta__submit-arrow">→</span>
              </span>
            </button>
          </form>
        </aside>
      </div>
    </section>
  )
}
