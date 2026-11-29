'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsAboutError,
  fetchCmsAbout,
  saveCmsAboutDocument,
  saveCmsAboutSection,
  selectCmsAboutData,
  selectCmsAboutError,
  selectCmsAboutSaveStatus,
  selectCmsAboutStatus,
} from '../../../store/slices/cms/cmsAboutSlice'
import { ABOUT_CMS_SECTIONS } from '../../config/aboutSections'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsImageField from '../CmsImageField'
import { CmsContentAreaLoader } from '../CmsLoader'
import '../../styles/CmsHome.css'

const SECTION_META = ABOUT_CMS_SECTIONS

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

export default function AboutContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const about = useAppSelector(selectCmsAboutData)
  const saveStatus = useAppSelector(selectCmsAboutSaveStatus)
  const error = useAppSelector(selectCmsAboutError)
  const loadStatus = useAppSelector(selectCmsAboutStatus)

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
    dispatch(fetchCmsAbout())
  }, [dispatch])

  useEffect(() => {
    if (about) {
      setDraft(structuredClone(about))
    }
  }, [about])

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
    dispatch(clearCmsAboutError())
    const result = await dispatch(
      saveCmsAboutDocument({
        title: draft.title || 'About Page',
        status: draft.status || 'published',
        data: draft,
      })
    )
    if (saveCmsAboutDocument.fulfilled.match(result)) {
      setMessage('About page saved.')
      toast.success('All About sections were saved.', 'Saved')
    } else {
      toast.error(
        result.payload ||
          error ||
          'The About page could not be saved. Please try again.',
      )
    }
  }

  async function handleSaveSection(sectionId) {
    if (!draft?.sections?.[sectionId]) return
    setMessage('')
    dispatch(clearCmsAboutError())
    const result = await dispatch(
      saveCmsAboutSection({
        sectionId,
        section: draft.sections[sectionId],
      })
    )
    if (saveCmsAboutSection.fulfilled.match(result)) {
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
            <h2 className="cms-panel__title">About page content</h2>
            <p className="cms-home__intro">
              Edit text and images for each About page section. Structure is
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
        <div className="cms-home__btn-group" role="tablist" aria-label="About sections">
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
                id={`about-tab-${sectionId}`}
                aria-selected={isActive}
                aria-controls={`about-panel-${sectionId}`}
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
          label={tabLoading ? 'Loading section' : 'Loading about content'}
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">About content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load the about page content. Please refresh and try again. If the issue continues, contact your administrator.'}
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
            id={`about-panel-${sectionId}`}
            aria-labelledby={`about-tab-${sectionId}`}
          >
            <div className="cms-home__tabpanel-head">
              <h3 className="cms-home__tabpanel-title">{label}</h3>
              <span className="cms-home__section-meta">Edit content</span>
            </div>

            {sectionId === 'hero' && (
              <AboutHeroEditor
                section={section}
                onChange={(next) => updateSection('hero', next)}
              />
            )}
            {sectionId === 'whyTrust' && (
              <WhyTrustEditor
                section={section}
                onChange={(next) => updateSection('whyTrust', next)}
              />
            )}
            {sectionId === 'whatGuidesUs' && (
              <WhatGuidesUsEditor
                section={section}
                onChange={(next) => updateSection('whatGuidesUs', next)}
              />
            )}
            {sectionId === 'ourCulture' && (
              <OurCultureEditor
                section={section}
                onChange={(next) => updateSection('ourCulture', next)}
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

function AboutHeroEditor({ section, onChange }) {
  const facts = section.facts || []

  function updateFact(index, patch) {
    const next = facts.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, facts: next })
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
        <Field label="CTA label">
          <TextInput
            value={section.cta?.label}
            onChange={(v) =>
              onChange({ ...section, cta: { ...section.cta, label: v } })
            }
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
        <Field label="CTA href">
          <TextInput
            value={section.cta?.href}
            onChange={(v) =>
              onChange({ ...section, cta: { ...section.cta, href: v } })
            }
          />
        </Field>
        <Field label="Lead text" full>
          <TextArea
            value={section.text}
            onChange={(v) => onChange({ ...section, text: v })}
          />
        </Field>
      </div>

      <div className="cms-home__grid" style={{ marginTop: '1rem' }}>
        <CmsImageField
          label="Primary image"
          folder="about"
          value={section.primaryImage?.src}
          altValue={section.primaryImage?.alt}
          onChange={(src) =>
            onChange({
              ...section,
              primaryImage: { ...section.primaryImage, src },
            })
          }
          onAltChange={(alt) =>
            onChange({
              ...section,
              primaryImage: { ...section.primaryImage, alt },
            })
          }
        />
        <CmsImageField
          label="Secondary image"
          folder="about"
          value={section.secondaryImage?.src}
          altValue={section.secondaryImage?.alt}
          onChange={(src) =>
            onChange({
              ...section,
              secondaryImage: { ...section.secondaryImage, src },
            })
          }
          onAltChange={(alt) =>
            onChange({
              ...section,
              secondaryImage: { ...section.secondaryImage, alt },
            })
          }
        />
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Facts
      </h4>
      {facts.map((fact, index) => (
        <div key={fact.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Label">
            <TextInput
              value={fact.label}
              onChange={(v) => updateFact(index, { label: v })}
            />
          </Field>
          <Field label="Detail">
            <TextInput
              value={fact.detail}
              onChange={(v) => updateFact(index, { detail: v })}
            />
          </Field>
        </div>
      ))}
    </>
  )
}

function WhyTrustEditor({ section, onChange }) {
  const gallery = section.gallery || []
  const reasons = section.reasons || []

  function updateGallery(index, patch) {
    const next = gallery.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, gallery: next })
  }

  function updateReason(index, patch) {
    const next = reasons.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, reasons: next })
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
        <Field label="Title">
          <TextInput
            value={section.title}
            onChange={(v) => onChange({ ...section, title: v })}
          />
        </Field>
        <Field label="Lead text" full>
          <TextArea
            value={section.lead}
            onChange={(v) => onChange({ ...section, lead: v })}
          />
        </Field>
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Gallery
      </h4>
      {gallery.map((photo, index) => (
        <div key={photo.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <CmsImageField
            label={`Image ${index + 1}`}
            folder="about"
            value={photo.src}
            altValue={photo.alt}
            onChange={(src) => updateGallery(index, { src })}
            onAltChange={(alt) => updateGallery(index, { alt })}
          />
        </div>
      ))}

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Reasons
      </h4>
      {reasons.map((reason, index) => (
        <div key={reason.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Title">
            <TextInput
              value={reason.title}
              onChange={(v) => updateReason(index, { title: v })}
            />
          </Field>
          <Field label="Icon (Iconify id)">
            <TextInput
              value={reason.icon}
              onChange={(v) => updateReason(index, { icon: v })}
            />
          </Field>
          <Field label="Text" full>
            <TextArea
              value={reason.text}
              onChange={(v) => updateReason(index, { text: v })}
            />
          </Field>
        </div>
      ))}
    </>
  )
}

function WhatGuidesUsEditor({ section, onChange }) {
  const guides = section.guides || []

  function updateGuide(index, patch) {
    const next = guides.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, guides: next })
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
        <Field label="Title">
          <TextInput
            value={section.title}
            onChange={(v) => onChange({ ...section, title: v })}
          />
        </Field>
        <Field label="Lead text" full>
          <TextArea
            value={section.lead}
            onChange={(v) => onChange({ ...section, lead: v })}
          />
        </Field>
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Guides
      </h4>
      {guides.map((guide, index) => (
        <div key={guide.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Label">
            <TextInput
              value={guide.label}
              onChange={(v) => updateGuide(index, { label: v })}
            />
          </Field>
          <Field label="Text" full>
            <TextArea
              value={guide.text}
              onChange={(v) => updateGuide(index, { text: v })}
            />
          </Field>
        </div>
      ))}
    </>
  )
}

function OurCultureEditor({ section, onChange }) {
  const points = section.points || []
  const gallery = section.gallery || []

  function updatePoint(index, patch) {
    const next = points.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, points: next })
  }

  function updateGallery(index, patch) {
    const next = gallery.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, gallery: next })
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
        <Field label="Title">
          <TextInput
            value={section.title}
            onChange={(v) => onChange({ ...section, title: v })}
          />
        </Field>
        <Field label="Lead text" full>
          <TextArea
            value={section.lead}
            onChange={(v) => onChange({ ...section, lead: v })}
          />
        </Field>
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Culture points
      </h4>
      {points.map((point, index) => (
        <div key={point.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Title">
            <TextInput
              value={point.title}
              onChange={(v) => updatePoint(index, { title: v })}
            />
          </Field>
          <Field label="Icon (Iconify id)">
            <TextInput
              value={point.icon}
              onChange={(v) => updatePoint(index, { icon: v })}
            />
          </Field>
          <Field label="Text" full>
            <TextArea
              value={point.text}
              onChange={(v) => updatePoint(index, { text: v })}
            />
          </Field>
        </div>
      ))}

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Gallery
      </h4>
      {gallery.map((photo, index) => (
        <div key={photo.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <CmsImageField
            label={`Image ${index + 1}`}
            folder="about"
            value={photo.src}
            altValue={photo.alt}
            onChange={(src) => updateGallery(index, { src })}
            onAltChange={(alt) => updateGallery(index, { alt })}
          />
        </div>
      ))}
    </>
  )
}
