'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsContactError,
  fetchCmsContact,
  saveCmsContactDocument,
  saveCmsContactSection,
  selectCmsContactData,
  selectCmsContactError,
  selectCmsContactSaveStatus,
  selectCmsContactStatus,
} from '../../../store/slices/cms/cmsContactSlice'
import { CONTACT_CMS_SECTIONS } from '../../config/contactSections'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsImageField from '../CmsImageField'
import { CmsContentAreaLoader } from '../CmsLoader'
import '../../styles/CmsHome.css'

const SECTION_META = CONTACT_CMS_SECTIONS

function Field({ label, children, full }) {
  const filled =
    children?.props?.value != null && String(children.props.value).length > 0

  return (
    <label
      className={`cms-home__field${full ? ' cms-home__field--full' : ''}${
        filled ? ' is-filled' : ''
      }`}
    >
      {children}
      <span className="cms-home__label">{label}</span>
    </label>
  )
}

function TextInput({ value, onChange, ...rest }) {
  return (
    <input
      className="cms-home__input"
      value={value ?? ''}
      placeholder=" "
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  )
}

function TextArea({ value, onChange, ...rest }) {
  return (
    <textarea
      className="cms-home__input cms-home__textarea"
      value={value ?? ''}
      placeholder=" "
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  )
}

export default function ContactContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const contact = useAppSelector(selectCmsContactData)
  const saveStatus = useAppSelector(selectCmsContactSaveStatus)
  const error = useAppSelector(selectCmsContactError)
  const loadStatus = useAppSelector(selectCmsContactStatus)

  const [draft, setDraft] = useState(null)
  const [message, setMessage] = useState('')
  const {
    activeId,
    selectTab,
    tabLoading,
    pageLoading,
    contentLoading,
    loadFailed,
  } = useCmsContentLoader({
    hasData: Boolean(draft),
    loadStatus,
    initialTabId: 'hero',
  })


  useEffect(() => {
    dispatch(fetchCmsContact())
  }, [dispatch])

  useEffect(() => {
    if (contact) {
      setDraft(structuredClone(contact))
    }
  }, [contact])

  const order = useMemo(() => {
    if (!draft?.order?.length) return SECTION_META.map((s) => s.id)
    return draft.order
  }, [draft])

  function updateSection(sectionId, updater) {
    setDraft((prev) => {
      if (!prev) return prev
      const current = prev.sections?.[sectionId] || { id: sectionId }
      const nextSection =
        typeof updater === 'function' ? updater(current) : { ...current, ...updater }
      return {
        ...prev,
        sections: {
          ...(prev.sections || {}),
          [sectionId]: nextSection,
        },
      }
    })
  }

  async function handleSaveAll() {
    if (!draft) return
    setMessage('')
    dispatch(clearCmsContactError())
    const result = await dispatch(
      saveCmsContactDocument({
        title: draft.title || 'Contact Page',
        status: draft.status || 'published',
        data: draft,
      })
    )
    if (saveCmsContactDocument.fulfilled.match(result)) {
      setMessage('Contact page saved.')
      toast.success('All Contact sections were saved.', 'Saved')
    } else {
      toast.error(
        result.payload ||
          error ||
          'The Contact page could not be saved. Please try again.',
      )
    }
  }

  async function handleSaveSection(sectionId) {
    if (!draft?.sections?.[sectionId]) return
    setMessage('')
    dispatch(clearCmsContactError())
    const result = await dispatch(
      saveCmsContactSection({
        sectionId,
        section: draft.sections[sectionId],
      })
    )
    if (saveCmsContactSection.fulfilled.match(result)) {
      const label = draft.sections[sectionId].label || sectionId
      setMessage(`${label} saved.`)
      toast.success(`${label} changes were saved to the server.`, 'Saved')
    } else {
      toast.error(
        result.payload ||
          error ||
          'This section could not be saved. Please try again.',
      )
    }
  }

  return (
    <div className="cms-home">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">Contact page content</h2>
            <p className="cms-home__intro">
              Edit text and images for each Contact page section. Structure is
              fixed— you can update existing content, then save your changes.
            </p>
          </div>
          <div className="cms-home__actions">
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={handleSaveAll}
              disabled={!draft || contentLoading || saveStatus === 'loading'}
            >
              <span>{saveStatus === 'loading' ? 'Saving…' : 'Save all'}</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
          </div>
        </div>
        {(message || error) && !contentLoading ? (
          <p className={`cms-home__status${error ? ' is-error' : ''}`}>
            {error || message}
          </p>
        ) : null}
      </div>

      

      <div className="cms-home__tabs-bar">
        <div
          className="cms-home__btn-group"
          role="tablist"
          aria-label="Contact sections"
        >
          {order.map((sectionId) => {
            const section = draft?.sections?.[sectionId]
            const meta = SECTION_META.find((s) => s.id === sectionId)
            const label = section?.label || meta?.label || sectionId
            const isActive = activeId === sectionId

            return (
              <button
                key={sectionId}
                type="button"
                role="tab"
                id={`contact-tab-${sectionId}`}
                aria-selected={isActive}
                aria-controls={`contact-panel-${sectionId}`}
                tabIndex={isActive ? 0 : -1}
                className={`cms-home__btn-group-item${isActive ? ' is-active' : ''}`}
                onClick={() => selectTab(sectionId)}
                disabled={pageLoading || (tabLoading && !isActive)}
              >
                <span className="cms-home__tab-label">{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {contentLoading ? (
        <CmsContentAreaLoader
          label={tabLoading ? 'Loading section' : 'Loading contact content'}
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">Contact content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load the contact page content. Please refresh and try again. If the issue continues, contact your administrator.'}
          </p>
        </div>
      ) : null}

      {!contentLoading && draft
        ? order.map((sectionId) => {
        const section = draft.sections?.[sectionId]
        if (!section || activeId !== sectionId) return null
        const meta = SECTION_META.find((s) => s.id === sectionId)
        const label = section.label || meta?.label || sectionId

        return (
          <article
            key={sectionId}
            className="cms-home__tabpanel cms-panel"
            role="tabpanel"
            id={`contact-panel-${sectionId}`}
            aria-labelledby={`contact-tab-${sectionId}`}
          >
            <div className="cms-home__tabpanel-head">
              <h3 className="cms-home__tabpanel-title">{label}</h3>
              <span className="cms-home__section-meta">Edit content</span>
            </div>

            {sectionId === 'hero' && (
              <HeroEditor
                section={section}
                onChange={(next) => updateSection('hero', next)}
              />
            )}
            {sectionId === 'offices' && (
              <OfficesEditor
                section={section}
                onChange={(next) => updateSection('offices', next)}
              />
            )}
            {sectionId === 'details' && (
              <DetailsEditor
                section={section}
                onChange={(next) => updateSection('details', next)}
              />
            )}

            <div className="cms-home__actions" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="cms-shell__btn cms-shell__btn--primary"
                onClick={() => handleSaveSection(sectionId)}
                disabled={saveStatus === 'loading'}
              >
                <span>Save changes</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <span className="cms-shell__btn-arrow">→</span>
                </span>
              </button>
            </div>
          </article>
        )
      })
        : null}
    </div>
  )
}

function HeroEditor({ section, onChange }) {
  const shots = section.shots || []
  const signals = section.signals || []

  function updateShot(index, patch) {
    const next = shots.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, shots: next })
  }

  function updateSignal(index, patch) {
    const next = signals.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    )
    onChange({ ...section, signals: next })
  }

  return (
    <>
      <div className="cms-home__grid">
        <Field label="Eyebrow">
          <TextInput
            value={section.eyebrow}
            onChange={(v) => onChange({ ...section, eyebrow: v })}
          />
        </Field>
        <Field label="Title (ink)">
          <TextInput
            value={section.titleInk}
            onChange={(v) => onChange({ ...section, titleInk: v })}
          />
        </Field>
        <Field label="Title (accent)">
          <TextInput
            value={section.titleAccent}
            onChange={(v) => onChange({ ...section, titleAccent: v })}
          />
        </Field>
        <Field label="Lead text (use {LOCATION_DELIVERY})" full>
          <TextArea
            value={section.text}
            onChange={(v) => onChange({ ...section, text: v })}
          />
        </Field>
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Images
      </h4>
      {shots.map((shot, index) => (
        <div key={shot.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <CmsImageField
            label={`Shot ${index + 1}`}
            folder="contact"
            value={shot.src}
            altValue={shot.alt}
            onChange={(src) => updateShot(index, { src })}
            onAltChange={(alt) => updateShot(index, { alt })}
          />
        </div>
      ))}

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Signals
      </h4>
      {signals.map((signal, index) => (
        <div key={signal.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Label">
            <TextInput
              value={signal.label}
              onChange={(v) => updateSignal(index, { label: v })}
            />
          </Field>
          <Field label="Detail">
            <TextInput
              value={signal.detail}
              onChange={(v) => updateSignal(index, { detail: v })}
            />
          </Field>
        </div>
      ))}
    </>
  )
}

function OfficesEditor({ section, onChange }) {
  const leads = section.leads || []
  const offices = section.offices || []
  const form = section.form || {}

  function updateLead(index, value) {
    const next = leads.map((item, i) => (i === index ? value : item))
    onChange({ ...section, leads: next })
  }

  function updateOffice(index, patch) {
    const next = offices.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    )
    onChange({ ...section, offices: next })
  }

  function updateForm(patch) {
    onChange({ ...section, form: { ...form, ...patch } })
  }

  return (
    <>
      <div className="cms-home__grid">
        <Field label="Eyebrow">
          <TextInput
            value={section.eyebrow}
            onChange={(v) => onChange({ ...section, eyebrow: v })}
          />
        </Field>
        <Field label="Title" full>
          <TextInput
            value={section.title}
            onChange={(v) => onChange({ ...section, title: v })}
          />
        </Field>
        {leads.map((lead, index) => (
          <Field key={index} label={`Lead paragraph ${index + 1}`} full>
            <TextArea value={lead} onChange={(v) => updateLead(index, v)} />
          </Field>
        ))}
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Offices
      </h4>
      {offices.map((office, index) => (
        <div key={office.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Region">
            <TextInput
              value={office.region}
              onChange={(v) => updateOffice(index, { region: v })}
            />
          </Field>
          <Field label="Title">
            <TextInput
              value={office.title}
              onChange={(v) => updateOffice(index, { title: v })}
            />
          </Field>
          <Field label="Detail" full>
            <TextArea
              value={office.detail}
              onChange={(v) => updateOffice(index, { detail: v })}
            />
          </Field>
          <Field label="Flag URL" full>
            <TextInput
              value={office.flag}
              onChange={(v) => updateOffice(index, { flag: v })}
            />
          </Field>
          <Field label="Latitude">
            <TextInput
              value={office.lat}
              onChange={(v) => updateOffice(index, { lat: Number(v) || v })}
            />
          </Field>
          <Field label="Longitude">
            <TextInput
              value={office.lon}
              onChange={(v) => updateOffice(index, { lon: Number(v) || v })}
            />
          </Field>
          <Field label="Maps URL" full>
            <TextInput
              value={office.mapsUrl}
              onChange={(v) => updateOffice(index, { mapsUrl: v })}
            />
          </Field>
        </div>
      ))}

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Form
      </h4>
      <div className="cms-home__grid">
        <Field label="Form eyebrow">
          <TextInput
            value={form.eyebrow}
            onChange={(v) => updateForm({ eyebrow: v })}
          />
        </Field>
        <Field label="Form title">
          <TextInput
            value={form.title}
            onChange={(v) => updateForm({ title: v })}
          />
        </Field>
        <Field label="Form text" full>
          <TextArea
            value={form.text}
            onChange={(v) => updateForm({ text: v })}
          />
        </Field>
        <Field label="Badge">
          <TextInput
            value={form.badge}
            onChange={(v) => updateForm({ badge: v })}
          />
        </Field>
        <Field label="Panel title">
          <TextInput
            value={form.panelTitle}
            onChange={(v) => updateForm({ panelTitle: v })}
          />
        </Field>
        <Field label="Panel text" full>
          <TextArea
            value={form.panelText}
            onChange={(v) => updateForm({ panelText: v })}
          />
        </Field>
        <Field label="Submit label">
          <TextInput
            value={form.submitLabel}
            onChange={(v) => updateForm({ submitLabel: v })}
          />
        </Field>
        <CmsImageField
          label="Form background"
          folder="contact"
          value={form.backgroundImage?.src}
          altValue={form.backgroundImage?.alt}
          onChange={(src) =>
            updateForm({
              backgroundImage: { ...form.backgroundImage, src },
            })
          }
          onAltChange={(alt) =>
            updateForm({
              backgroundImage: { ...form.backgroundImage, alt },
            })
          }
        />
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Service options
      </h4>
      <div className="cms-home__grid">
        {(form.serviceOptions || []).map((option, index) => (
          <Field key={index} label={`Service ${index + 1}`} full>
            <TextInput
              value={option}
              onChange={(v) => {
                const next = (form.serviceOptions || []).map((item, i) =>
                  i === index ? v : item
                )
                updateForm({ serviceOptions: next })
              }}
            />
          </Field>
        ))}
      </div>
    </>
  )
}

function DetailsEditor({ section, onChange }) {
  return (
    <div className="cms-home__grid">
      <Field label="Address" full>
        <TextArea
          value={section.address}
          onChange={(v) => onChange({ ...section, address: v })}
        />
      </Field>
      <Field label="Maps URL" full>
        <TextInput
          value={section.mapsUrl}
          onChange={(v) => onChange({ ...section, mapsUrl: v })}
        />
      </Field>
      <Field label="Email">
        <TextInput
          value={section.email}
          onChange={(v) => onChange({ ...section, email: v })}
        />
      </Field>
      <Field label="Phone (display)">
        <TextInput
          value={section.phone}
          onChange={(v) => onChange({ ...section, phone: v })}
        />
      </Field>
      <Field label="Phone (tel link)">
        <TextInput
          value={section.phoneTel}
          onChange={(v) => onChange({ ...section, phoneTel: v })}
        />
      </Field>
      <Field label="Delivery text ({LOCATION_DELIVERY})" full>
        <TextArea
          value={section.delivery}
          onChange={(v) => onChange({ ...section, delivery: v })}
        />
      </Field>
      <Field label="Meta line" full>
        <TextInput
          value={section.meta}
          onChange={(v) => onChange({ ...section, meta: v })}
        />
      </Field>
    </div>
  )
}
