'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import AppIcon from './AppIcon'
import ContactDotMap from './ContactDotMap'
import { resolveMediaUrl } from '../lib/mediaUrl'
import publicAxios from '../store/api/publicAxios'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import { selectContactOfficesSection } from '../store/slices/contact/contactOfficesSlice'
import { selectContactDetailsSection } from '../store/slices/contact/contactDetailsSlice'
import { useToast } from './toast/ToastProvider'
import { isValidEmail, toastIfInvalid } from '../lib/formToast'
import { canSubmitForm } from '../lib/clientSubmitGuard'
import '../styles/ContactOffices.css'

const initialForm = {
  name: '',
  email: '',
  phone: '',
  service: '',
  message: '',
}

export default function ContactOffices() {
  const toast = useToast()
  const section = useAppSelector(selectContactOfficesSection)
  const details = useAppSelector(selectContactDetailsSection)
  const location = useAppSelector(selectContentData('location')) || {}

  const CONTACT_EMAIL = details?.email || location.email || ''
  const CONTACT_PHONE = details?.phone || location.phone || ''
  const CONTACT_PHONE_TEL = details?.phoneTel || location.phoneTel || ''
  const LOCATION_ADDRESS = details?.address || location.address || ''
  const LOCATION_MAPS_URL = details?.mapsUrl || location.mapsUrl || ''
  const LOCATION_META = details?.meta || location.meta || ''

  const offices = useMemo(() => {
    const list = section?.offices || []
    return list.map((office) => {
      const isKent = office.id === 'kent' || office.useLocationMaps
      return {
        ...office,
        detail: isKent ? LOCATION_ADDRESS || office.detail : office.detail,
        mapsUrl:
          isKent || office.useLocationMaps
            ? LOCATION_MAPS_URL || office.mapsUrl
            : office.mapsUrl,
      }
    })
  }, [section, LOCATION_ADDRESS, LOCATION_MAPS_URL])

  const formCopy = section?.form || {}
  const serviceOptions = formCopy.serviceOptions || []

  const [form, setForm] = useState(initialForm)
  const [activeId, setActiveId] = useState('kent')
  const [serviceOpen, setServiceOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState('')
  const [statusError, setStatusError] = useState(false)
  const serviceRef = useRef(null)
  const messageRef = useRef(null)
  const serviceListId = useId()

  useEffect(() => {
    if (!offices.length) return
    if (!offices.some((o) => o.id === activeId)) {
      setActiveId(offices[0].id)
    }
  }, [offices, activeId])

  const selectLocation = (id) => {
    setActiveId(id || offices[0]?.id || 'kent')
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setActiveId(offices[0]?.id || 'kent')
        setServiceOpen(false)
      }
    }

    function onPointerDown(event) {
      if (!serviceRef.current?.contains(event.target)) {
        setServiceOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [offices])

  useEffect(() => {
    const ta = messageRef.current
    if (!ta) return

    const onWheel = (event) => {
      const maxScroll = ta.scrollHeight - ta.clientHeight
      if (maxScroll <= 1) return

      const next = Math.min(maxScroll, Math.max(0, ta.scrollTop + event.deltaY))
      if (next === ta.scrollTop) return

      ta.scrollTop = next
      event.preventDefault()
      event.stopPropagation()
    }

    ta.addEventListener('wheel', onWheel, { passive: false })
    return () => ta.removeEventListener('wheel', onWheel)
  }, [])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function selectService(service) {
    setForm((current) => ({ ...current, service }))
    setServiceOpen(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const throttle = canSubmitForm('contact-offices')
    if (!throttle.ok) {
      toast.error(throttle.message, 'Please wait')
      return
    }

    const ok = toastIfInvalid(toast, [
      {
        ok: Boolean(form.name.trim()),
        message: 'Name is required.',
      },
      {
        ok: Boolean(form.email.trim()),
        message: 'Email is required.',
      },
      {
        ok: !form.email.trim() || isValidEmail(form.email),
        message: 'Please enter a valid email address.',
      },
      {
        ok: Boolean(form.phone.trim()),
        message: 'Phone number is required.',
      },
      {
        ok: Boolean(form.service.trim()),
        message: 'Please select the service you are interested in.',
      },
      {
        ok: Boolean(form.message.trim()),
        message: 'Please include a short message for our team.',
      },
    ])
    if (!ok) {
      setStatusError(true)
      setStatus('Please complete the required fields.')
      return
    }

    setSubmitting(true)
    setStatusError(false)
    setStatus('Sending your message…')

    try {
      const { data } = await publicAxios.post('/leads', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        service: form.service.trim(),
        message: form.message.trim(),
        source: 'contact',
        page: '/contact',
      })
      setForm(initialForm)
      setStatusError(false)
      const ok =
        data?.message ||
        'Thank you — your message has been sent to our team.'
      setStatus(ok)
      toast.success(ok, 'Message sent')
    } catch (err) {
      const msg =
        err.message ||
        'We could not send your message. Please try again or email hr@bladefintechnologies.com.'
      setStatusError(true)
      setStatus(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (!section) return null

  const leads = section.leads || []
  const bgSrc = resolveMediaUrl(formCopy.backgroundImage?.src)

  return (
    <section
      className="contact-offices"
      id="contact-offices"
      aria-labelledby="contact-offices-heading"
    >
      <div className="contact-offices__inner">
        <header className="contact-offices__header">
          <div className="contact-offices__heading">
            <p className="contact-offices__eyebrow">{section.eyebrow}</p>
            <h2 id="contact-offices-heading" className="contact-offices__title">
              {section.title}
            </h2>
          </div>
          <div className="contact-offices__copy">
            {leads.map((lead, index) => (
              <p key={index} className="contact-offices__lead">
                {lead}
              </p>
            ))}
          </div>
        </header>

        <ul className="contact-offices__locations">
          {offices.map((office) => (
            <li key={office.id} className="contact-offices__location-item">
              <button
                type="button"
                className={`contact-offices__location${
                  activeId === office.id ? ' is-active' : ''
                }`}
                aria-pressed={activeId === office.id}
                onClick={() => selectLocation(office.id)}
              >
                <span className="contact-offices__region">{office.region}</span>
                <span className="contact-offices__place">{office.title}</span>
                <span className="contact-offices__detail">{office.detail}</span>
                <span className="contact-offices__flag-wrap" aria-hidden="true">
                  <img
                    className="contact-offices__flag"
                    src={office.flag}
                    alt=""
                    loading="lazy"
                    width={112}
                    height={76}
                  />
                </span>
              </button>
            </li>
          ))}
        </ul>

        <dl className="contact-offices__direct" aria-label="Contact Us">
          <div className="contact-offices__direct-item">
            <dt>Address</dt>
            <dd>
              <a
                className="contact-offices__direct-link"
                href={LOCATION_MAPS_URL}
                target="_blank"
                rel="noreferrer"
              >
                {LOCATION_ADDRESS}
              </a>
            </dd>
          </div>
          <div className="contact-offices__direct-item">
            <dt>Email</dt>
            <dd>
              <a
                className="contact-offices__direct-link"
                href={`mailto:${CONTACT_EMAIL}`}
              >
                {CONTACT_EMAIL}
              </a>
            </dd>
          </div>
          <div className="contact-offices__direct-item">
            <dt>Phone</dt>
            <dd>
              <a
                className="contact-offices__direct-link"
                href={`tel:${CONTACT_PHONE_TEL}`}
              >
                {CONTACT_PHONE}
              </a>
            </dd>
          </div>
        </dl>

        <div className="contact-offices__panel">
          <aside className="contact-offices__map-side">
            <ContactDotMap
              locations={offices}
              activeId={activeId}
              onSelect={selectLocation}
            />
          </aside>

          <div className="contact-offices__form-side">
            <div className="contact-offices__form-media">
              {bgSrc ? (
                <img
                  className="contact-offices__form-bg"
                  src={bgSrc}
                  alt={formCopy.backgroundImage?.alt || ''}
                  loading="lazy"
                />
              ) : null}
              <span className="contact-offices__form-shade" aria-hidden="true" />

              <div className="contact-offices__form-copy">
                <p className="contact-offices__form-eyebrow">{formCopy.eyebrow}</p>
                <h3 className="contact-offices__form-title">{formCopy.title}</h3>
                <p className="contact-offices__form-text">{formCopy.text}</p>
                <p className="contact-offices__form-meta">{LOCATION_META}</p>
              </div>
            </div>

            <aside className="contact-offices__form-panel">
              <span className="contact-offices__form-badge">{formCopy.badge}</span>
              <h3 className="contact-offices__form-panel-title">
                {formCopy.panelTitle}
              </h3>
              <p className="contact-offices__form-panel-text">
                {formCopy.panelText}
              </p>

              <form
                className="contact-offices__form"
                onSubmit={handleSubmit}
                noValidate
              >
                <div
                  className={`contact-offices__field${form.name ? ' is-filled' : ''}`}
                >
                  <input
                    id="contact-name"
                    className="contact-offices__input"
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Your full name"
                    value={form.name}
                    onChange={updateField}
                    required
                  />
                  <label className="contact-offices__label" htmlFor="contact-name">
                    Full Name *
                  </label>
                </div>

                <div
                  className={`contact-offices__field${form.email ? ' is-filled' : ''}`}
                >
                  <input
                    id="contact-email"
                    className="contact-offices__input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@organisation.com"
                    value={form.email}
                    onChange={updateField}
                    required
                  />
                  <label className="contact-offices__label" htmlFor="contact-email">
                    Email Address *
                  </label>
                </div>

                <div
                  className={`contact-offices__field${form.phone ? ' is-filled' : ''}`}
                >
                  <input
                    id="contact-phone"
                    className="contact-offices__input"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="+1 (555) 000-0000"
                    value={form.phone}
                    onChange={updateField}
                    required
                  />
                  <label className="contact-offices__label" htmlFor="contact-phone">
                    Phone Number *
                  </label>
                </div>

                <div
                  className={`contact-offices__field contact-offices__field--select${
                    form.service ? ' is-filled' : ''
                  }${serviceOpen ? ' is-open' : ''}`}
                  ref={serviceRef}
                >
                  <input
                    type="hidden"
                    name="service"
                    value={form.service}
                    required
                  />
                  <button
                    id="contact-service"
                    type="button"
                    className="contact-offices__input contact-offices__select-trigger"
                    aria-haspopup="listbox"
                    aria-expanded={serviceOpen}
                    aria-controls={serviceListId}
                    onClick={() => setServiceOpen((open) => !open)}
                  >
                    <span
                      className={`contact-offices__select-value${
                        form.service ? '' : ' is-placeholder'
                      }`}
                    >
                      {form.service || 'Select a service'}
                    </span>
                    <AppIcon
                      icon="lucide:chevron-down"
                      className="contact-offices__select-chevron"
                      size={16}
                      strokeWidth={2.2}
                    />
                  </button>
                  <label className="contact-offices__label" htmlFor="contact-service">
                    Service Interested In *
                  </label>

                  {serviceOpen ? (
                    <ul
                      id={serviceListId}
                      className="contact-offices__select-menu"
                      role="listbox"
                      aria-label="Service interested in"
                    >
                      {serviceOptions.map((service) => {
                        const selected = form.service === service
                        return (
                          <li key={service} role="presentation">
                            <button
                              type="button"
                              role="option"
                              aria-selected={selected}
                              className={`contact-offices__select-option${
                                selected ? ' is-selected' : ''
                              }`}
                              onClick={() => selectService(service)}
                            >
                              {service}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                </div>

                <div
                  className={`contact-offices__field contact-offices__field--full${
                    form.message ? ' is-filled' : ''
                  }`}
                >
                  <textarea
                    ref={messageRef}
                    id="contact-message"
                    className="contact-offices__input contact-offices__textarea"
                    name="message"
                    rows={6}
                    placeholder="Tell us about your priorities"
                    value={form.message}
                    onChange={updateField}
                    required
                    data-lenis-prevent
                  />
                  <label className="contact-offices__label" htmlFor="contact-message">
                    Message *
                  </label>
                </div>

                <div className="contact-offices__actions">
                  <button
                    className="contact-offices__submit"
                    type="submit"
                    disabled={submitting}
                  >
                    <span>
                      {submitting
                        ? 'Sending…'
                        : formCopy.submitLabel || 'Send Message'}
                    </span>
                    <span className="contact-offices__submit-icon" aria-hidden="true">
                      <span className="contact-offices__submit-arrow">→</span>
                    </span>
                  </button>
                </div>
                {status ? (
                  <p
                    className={`contact-offices__form-status${
                      statusError ? ' is-error' : ''
                    }`}
                    role="status"
                    aria-live="polite"
                  >
                    {status}
                  </p>
                ) : null}
              </form>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}
