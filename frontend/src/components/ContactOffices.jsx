'use client'

import { useEffect, useId, useRef, useState } from 'react'
import AppIcon from './AppIcon'
import ContactDotMap from './ContactDotMap'
import formBuildingsImage from '../assets/images/form-buildings.jpg'
import { assetSrc } from '../lib/asset'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import '../styles/ContactOffices.css'

const serviceOptions = [
  'Dynamics 365 ERP',
  'Dynamics 365 CRM',
  'Microsoft Power Platform',
  'Salesforce',
  'Cloud & Microsoft Copilot',
  'AI & Machine Learning',
]

const initialForm = {
  name: '',
  email: '',
  phone: '',
  service: '',
  message: '',
}

export default function ContactOffices() {
  const location = useAppSelector(selectContentData('location')) || {}
  const CONTACT_EMAIL = location.email || ''
  const CONTACT_PHONE = location.phone || ''
  const CONTACT_PHONE_TEL = location.phoneTel || ''
  const LOCATION_ADDRESS = location.address || ''
  const LOCATION_MAPS_URL = location.mapsUrl || ''
  const LOCATION_META = location.meta || ''

  const offices = [
    {
      id: 'kent',
      region: 'USA',
      title: 'Kent, WA',
      detail: LOCATION_ADDRESS,
      flag: 'https://flagcdn.com/w320/us.png',
      flagAlt: 'United States flag',
      lat: 47.3809,
      lon: -122.1565,
      mapsUrl: LOCATION_MAPS_URL,
    },
    {
      id: 'pakistan',
      region: 'Pakistan',
      title: 'Engineering hub',
      detail: 'Build and support capacity for US client programs',
      flag: 'https://flagcdn.com/w320/pk.png',
      flagAlt: 'Pakistan flag',
      lat: 30.4,
      lon: 69.3,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Pakistan',
    },
    {
      id: 'dubai',
      region: 'Dubai',
      title: 'Regional delivery',
      detail: 'Nearshore coordination across time zones for US teams',
      flag: 'https://flagcdn.com/w320/ae.png',
      flagAlt: 'United Arab Emirates flag',
      lat: 25.2,
      lon: 55.27,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Dubai%2C%20United%20Arab%20Emirates',
    },
  ]

  const [form, setForm] = useState(initialForm)
  const [activeId, setActiveId] = useState('kent')
  const [serviceOpen, setServiceOpen] = useState(false)
  const serviceRef = useRef(null)
  const messageRef = useRef(null)
  const serviceListId = useId()

  const selectLocation = (id) => {
    setActiveId(id || 'kent')
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setActiveId('kent')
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
  }, [])

  // Lenis smoothWheel steals wheel events; keep overflow scrolling inside the fixed-height textarea.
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

  function handleSubmit(event) {
    event.preventDefault()
  }

  return (
    <section
      className="contact-offices"
      id="contact-offices"
      aria-labelledby="contact-offices-heading"
    >
      <div className="contact-offices__inner">
        <header className="contact-offices__header">
          <div className="contact-offices__heading">
            <p className="contact-offices__eyebrow">Locations</p>
            <h2 id="contact-offices-heading" className="contact-offices__title">
              Global Reach With Local Accountability
            </h2>
          </div>
          <div className="contact-offices__copy">
            <p className="contact-offices__lead">
              Bladefin Technologies is headquartered in Kent, Washington, with
              delivery capacity in Pakistan and Dubai — so US clients get onshore
              ownership and offshore execution without losing clarity.
            </p>
            <p className="contact-offices__lead">
              From first conversation through go-live and support, every location
              stays aligned on the same delivery standard: durable platforms,
              practical communication, and outcomes that hold after launch.
            </p>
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
              <img
                className="contact-offices__form-bg"
                src={assetSrc(formBuildingsImage)}
                alt=""
                loading="lazy"
              />
              <span className="contact-offices__form-shade" aria-hidden="true" />

              <div className="contact-offices__form-copy">
                <p className="contact-offices__form-eyebrow">Reach the team</p>
                <h3 className="contact-offices__form-title">Start a Conversation</h3>
                <p className="contact-offices__form-text">
                  Tell us what you are building or modernizing. A Bladefin lead
                  will follow up with clear next steps.
                </p>
                <p className="contact-offices__form-meta">{LOCATION_META}</p>
              </div>
            </div>

            <aside className="contact-offices__form-panel">
              <span className="contact-offices__form-badge">Contact</span>
              <h3 className="contact-offices__form-panel-title">Send us a message</h3>
              <p className="contact-offices__form-panel-text">
                Share a few details and we will reply with the right next step.
              </p>

              <form className="contact-offices__form" onSubmit={handleSubmit}>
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
                  <button className="contact-offices__submit" type="submit">
                    <span>Send Message</span>
                    <span className="contact-offices__submit-icon" aria-hidden="true">
                      <span className="contact-offices__submit-arrow">→</span>
                    </span>
                  </button>
                </div>
              </form>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}
