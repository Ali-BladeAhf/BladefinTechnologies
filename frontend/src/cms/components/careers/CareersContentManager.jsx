'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsCareersError,
  fetchCmsCareers,
  saveCmsCareersDocument,
  saveCmsCareersSection,
  selectCmsCareersData,
  selectCmsCareersError,
  selectCmsCareersSaveStatus,
  selectCmsCareersStatus,
} from '../../../store/slices/cms/cmsCareersSlice'
import { CAREERS_CMS_SECTIONS } from '../../config/careersSections'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsImageField from '../CmsImageField'
import { CmsContentAreaLoader } from '../CmsLoader'
import '../../styles/CmsHome.css'

const SECTION_META = CAREERS_CMS_SECTIONS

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

export default function CareersContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const careers = useAppSelector(selectCmsCareersData)
  const saveStatus = useAppSelector(selectCmsCareersSaveStatus)
  const error = useAppSelector(selectCmsCareersError)
  const loadStatus = useAppSelector(selectCmsCareersStatus)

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
    dispatch(fetchCmsCareers())
  }, [dispatch])

  useEffect(() => {
    if (careers) {
      setDraft(structuredClone(careers))
    }
  }, [careers])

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
    dispatch(clearCmsCareersError())
    const result = await dispatch(
      saveCmsCareersDocument({
        title: draft.title || 'Careers Page',
        status: draft.status || 'published',
        data: draft,
      })
    )
    if (saveCmsCareersDocument.fulfilled.match(result)) {
      setMessage('Careers page saved.')
      toast.success('All Careers sections were saved.', 'Saved')
    } else {
      toast.error(
        result.payload ||
          error ||
          'The Careers page could not be saved. Please try again.',
      )
    }
  }

  async function handleSaveSection(sectionId) {
    if (!draft?.sections?.[sectionId]) return
    setMessage('')
    dispatch(clearCmsCareersError())
    const result = await dispatch(
      saveCmsCareersSection({
        sectionId,
        section: draft.sections[sectionId],
      })
    )
    if (saveCmsCareersSection.fulfilled.match(result)) {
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
            <h2 className="cms-panel__title">Careers page content</h2>
            <p className="cms-home__intro">
              Edit text and images for each Careers page section. Structure is
              fixed— you can update existing content, then save your changes. Job
              cards are managed under{' '}
              <Link href="/cms/roles">Open Roles</Link>.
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
          aria-label="Careers sections"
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
                id={`careers-tab-${sectionId}`}
                aria-selected={isActive}
                aria-controls={`careers-panel-${sectionId}`}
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
          label={tabLoading ? 'Loading section' : 'Loading careers content'}
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">Careers content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load the careers page content. Please refresh and try again. If the issue continues, contact your administrator.'}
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
            id={`careers-panel-${sectionId}`}
            aria-labelledby={`careers-tab-${sectionId}`}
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
            {sectionId === 'openRoles' && (
              <OpenRolesEditor
                section={section}
                onChange={(next) => updateSection('openRoles', next)}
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

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Images
      </h4>
      {shots.map((shot, index) => (
        <div key={shot.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <CmsImageField
            label={`Shot ${index + 1}`}
            folder="careers"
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
      <div className="cms-home__grid">
        {signals.map((signal, index) => (
          <Field key={signal.id || index} label={`Signal ${index + 1} label`}>
            <TextInput
              value={signal.label}
              onChange={(v) => updateSignal(index, { label: v })}
            />
          </Field>
        ))}
        {signals.map((signal, index) => (
          <Field key={`d-${signal.id || index}`} label={`Signal ${index + 1} detail`}>
            <TextInput
              value={signal.detail}
              onChange={(v) => updateSignal(index, { detail: v })}
            />
          </Field>
        ))}
      </div>
    </>
  )
}

function OpenRolesEditor({ section, onChange }) {
  return (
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
      <Field label="Panel label">
        <TextInput
          value={section.panelLabel}
          onChange={(v) => onChange({ ...section, panelLabel: v })}
        />
      </Field>
      <Field label="Panel text" full>
        <TextArea
          value={section.panelText}
          onChange={(v) => onChange({ ...section, panelText: v })}
        />
      </Field>
      <p className="cms-home__status" style={{ gridColumn: '1 / -1' }}>
        Job cards (title, logo, experience, vacancies, etc.) are managed in{' '}
        <Link href="/cms/roles">Catalog → Open Roles</Link>. Clip-path card
        styles rotate automatically by position on the public page.
      </p>
    </div>
  )
}
