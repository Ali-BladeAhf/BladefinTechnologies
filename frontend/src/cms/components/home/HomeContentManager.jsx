'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsHomeError,
  fetchCmsHome,
  saveCmsHomeDocument,
  saveCmsHomeSection,
  selectCmsHomeData,
  selectCmsHomeError,
  selectCmsHomeSaveStatus,
  selectCmsHomeStatus,
} from '../../../store/slices/cms/cmsHomeSlice'
import { HOME_CMS_SECTIONS } from '../../config/homeSections'
import { useToast } from '../../../components/toast/ToastProvider'
import { apiErrorMessage, apiSuccessMessage } from '../../../lib/apiMessage'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsImageField from '../CmsImageField'
import { CmsContentAreaLoader } from '../CmsLoader'
import '../../styles/CmsHome.css'

const SECTION_META = HOME_CMS_SECTIONS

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

export default function HomeContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const home = useAppSelector(selectCmsHomeData)
  const saveStatus = useAppSelector(selectCmsHomeSaveStatus)
  const error = useAppSelector(selectCmsHomeError)
  const loadStatus = useAppSelector(selectCmsHomeStatus)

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
    dispatch(fetchCmsHome())
  }, [dispatch])

  useEffect(() => {
    if (home) {
      setDraft(structuredClone(home))
    }
  }, [home])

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
    dispatch(clearCmsHomeError())
    const result = await dispatch(
      saveCmsHomeDocument({
        title: 'Home Page',
        data: draft,
        status: 'published',
      })
    )
    if (saveCmsHomeDocument.fulfilled.match(result)) {
      const msg = apiSuccessMessage(result.payload, 'Home page saved.')
      setMessage(msg)
      toast.success(msg, 'Saved')
    } else {
      toast.error(apiErrorMessage(result.payload || error))
    }
  }

  async function handleSaveSection(sectionId) {
    if (!draft?.sections?.[sectionId]) return
    setMessage('')
    dispatch(clearCmsHomeError())
    const result = await dispatch(
      saveCmsHomeSection({
        sectionId,
        section: draft.sections[sectionId],
      })
    )
    if (saveCmsHomeSection.fulfilled.match(result)) {
      const msg = apiSuccessMessage(result.payload, 'Home section saved.')
      setMessage(msg)
      toast.success(msg, 'Saved')
    } else {
      toast.error(apiErrorMessage(result.payload || error))
    }
  }

  return (
    <div className="cms-home">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">Home page content</h2>
            <p className="cms-home__intro">
              Edit text and images for each homepage section. Structure is fixed—
              you can update existing content, then save your changes.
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
          aria-label="Home sections"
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
                id={`home-tab-${sectionId}`}
                aria-selected={isActive}
                aria-controls={`home-panel-${sectionId}`}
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
          label={tabLoading ? 'Loading section' : 'Loading home content'}
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">Home content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load the home page content. Please refresh and try again. If the issue continues, contact your administrator.'}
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
                id={`home-panel-${sectionId}`}
                aria-labelledby={`home-tab-${sectionId}`}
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
                {sectionId === 'whoWeAre' && (
                  <WhoWeAreEditor
                    section={section}
                    onChange={(next) => updateSection('whoWeAre', next)}
                  />
                )}
                {sectionId === 'whyChooseUs' && (
                  <WhyChooseUsEditor
                    section={section}
                    onChange={(next) => updateSection('whyChooseUs', next)}
                  />
                )}
                {sectionId === 'ourServices' && (
                  <SimpleHeaderEditor
                    section={section}
                    onChange={(next) => updateSection('ourServices', next)}
                    fields={[
                      ['watermark', 'Watermark title'],
                      ['heading', 'Heading'],
                      ['lead', 'Lead text'],
                    ]}
                    hint="Service cards themselves are managed under Catalog → Services."
                  />
                )}
                {sectionId === 'platforms' && (
                  <SimpleHeaderEditor
                    section={section}
                    onChange={(next) => updateSection('platforms', next)}
                    fields={[
                      ['watermark', 'Watermark title'],
                      ['lead', 'Lead text'],
                    ]}
                  />
                )}
                {sectionId === 'consultation' && (
                  <ConsultationEditor
                    section={section}
                    onChange={(next) => updateSection('consultation', next)}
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

function SimpleHeaderEditor({ section, onChange, fields, hint }) {
  return (
    <>
      <div className="cms-home__grid">
        {fields.map(([key, label]) => (
          <Field key={key} label={label} full={key === 'lead' || key === 'text'}>
            {key === 'lead' || key === 'text' ? (
              <TextArea value={section[key]} onChange={(v) => onChange({ ...section, [key]: v })} />
            ) : (
              <TextInput value={section[key]} onChange={(v) => onChange({ ...section, [key]: v })} />
            )}
          </Field>
        ))}
      </div>
      {hint ? <p className="cms-home__hint">{hint}</p> : null}
    </>
  )
}

function HeroEditor({ section, onChange }) {
  const slides = section.slides || []
  const highlights = section.highlights || []

  function updateSlide(index, patch) {
    const next = slides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide))
    onChange({ ...section, slides: next })
  }

  function updateHighlight(index, patch) {
    const next = highlights.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, highlights: next })
  }

  return (
    <>
      <div className="cms-home__grid">
        <Field label="Primary CTA label">
          <TextInput
            value={section.primaryCta?.label}
            onChange={(v) =>
              onChange({ ...section, primaryCta: { ...section.primaryCta, label: v } })
            }
          />
        </Field>
        <Field label="Primary CTA href">
          <TextInput
            value={section.primaryCta?.href}
            onChange={(v) =>
              onChange({ ...section, primaryCta: { ...section.primaryCta, href: v } })
            }
          />
        </Field>
        <Field label="Secondary CTA label">
          <TextInput
            value={section.secondaryCta?.label}
            onChange={(v) =>
              onChange({
                ...section,
                secondaryCta: { ...section.secondaryCta, label: v },
              })
            }
          />
        </Field>
        <Field label="Secondary CTA href">
          <TextInput
            value={section.secondaryCta?.href}
            onChange={(v) =>
              onChange({
                ...section,
                secondaryCta: { ...section.secondaryCta, href: v },
              })
            }
          />
        </Field>
      </div>

      <div className="cms-home__card-head" style={{ marginTop: '1rem' }}>
        <h3 className="cms-home__card-title">Hero slides</h3>
      </div>

      <div className="cms-home__list">
        {slides.map((slide, index) => (
          <div key={slide.id || index} className="cms-home__card">
            <div className="cms-home__card-head">
              <h4 className="cms-home__card-title">Slide {index + 1}</h4>
            </div>
            <div className="cms-home__grid">
              <Field label="Eyebrow">
                <TextInput
                  value={slide.eyebrow}
                  onChange={(v) => updateSlide(index, { eyebrow: v })}
                />
              </Field>
              <Field label="Title ink">
                <TextInput
                  value={slide.titleInk}
                  onChange={(v) => updateSlide(index, { titleInk: v })}
                />
              </Field>
              <Field label="Title accent">
                <TextInput
                  value={slide.titleAccent}
                  onChange={(v) => updateSlide(index, { titleAccent: v })}
                />
              </Field>
              <Field label="Body text" full>
                <TextArea
                  value={slide.text}
                  onChange={(v) => updateSlide(index, { text: v })}
                />
              </Field>
              {(slide.images || []).map((image, imageIndex) => (
                <CmsImageField
                  key={imageIndex}
                  label={`Image ${imageIndex + 1}`}
                  value={image.src}
                  altValue={image.alt}
                  onChange={(v) => {
                    const images = (slide.images || []).map((img, i) =>
                      i === imageIndex ? { ...img, src: v } : img
                    )
                    updateSlide(index, { images })
                  }}
                  onAltChange={(v) => {
                    const images = (slide.images || []).map((img, i) =>
                      i === imageIndex ? { ...img, alt: v } : img
                    )
                    updateSlide(index, { images })
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="cms-home__card-head" style={{ marginTop: '1rem' }}>
        <h3 className="cms-home__card-title">Highlight chips</h3>
      </div>
      <div className="cms-home__list">
        {highlights.map((item, index) => (
          <div key={item.id || index} className="cms-home__card">
            <div className="cms-home__card-head">
              <h4 className="cms-home__card-title">Highlight {index + 1}</h4>
            </div>
            <div className="cms-home__grid">
              <Field label="Icon (Iconify id)">
                <TextInput
                  value={item.icon}
                  onChange={(v) => updateHighlight(index, { icon: v })}
                />
              </Field>
              <Field label="Title">
                <TextInput
                  value={item.title}
                  onChange={(v) => updateHighlight(index, { title: v })}
                />
              </Field>
              <Field label="Subtitle">
                <TextInput
                  value={item.subtitle}
                  onChange={(v) => updateHighlight(index, { subtitle: v })}
                />
              </Field>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function WhoWeAreEditor({ section, onChange }) {
  const highlights = section.highlights || []
  const facts = section.facts || []

  return (
    <>
      <div className="cms-home__grid">
        <Field label="Title">
          <TextInput
            value={section.title}
            onChange={(v) => onChange({ ...section, title: v })}
          />
        </Field>
        <CmsImageField
          label="Section image"
          value={section.image?.src}
          altValue={section.image?.alt}
          onChange={(v) =>
            onChange({ ...section, image: { ...section.image, src: v } })
          }
          onAltChange={(v) =>
            onChange({ ...section, image: { ...section.image, alt: v } })
          }
        />
        <Field label="Lead paragraph" full>
          <TextArea
            value={section.lead}
            onChange={(v) => onChange({ ...section, lead: v })}
          />
        </Field>
        <Field label="More paragraph" full>
          <TextArea
            value={section.more}
            onChange={(v) => onChange({ ...section, more: v })}
          />
        </Field>
        <Field label="CTA label">
          <TextInput
            value={section.cta?.label}
            onChange={(v) => onChange({ ...section, cta: { ...section.cta, label: v } })}
          />
        </Field>
        <Field label="CTA href">
          <TextInput
            value={section.cta?.href}
            onChange={(v) => onChange({ ...section, cta: { ...section.cta, href: v } })}
          />
        </Field>
      </div>
      <p className="cms-home__hint">
        Use <code>{'{LOCATION_DELIVERY}'}</code> in lead text to inject the location delivery
        string from CMS location settings.
      </p>

      <div className="cms-home__card-head" style={{ marginTop: '1rem' }}>
        <h3 className="cms-home__card-title">Highlights</h3>
      </div>
      <div className="cms-home__list">
        {highlights.map((item, index) => (
          <div key={item.id || index} className="cms-home__card">
            <div className="cms-home__grid">
              <Field label="Label">
                <TextInput
                  value={item.label}
                  onChange={(v) => {
                    const next = highlights.map((h, i) =>
                      i === index ? { ...h, label: v } : h
                    )
                    onChange({ ...section, highlights: next })
                  }}
                />
              </Field>
              <Field label="Icon">
                <TextInput
                  value={item.icon}
                  onChange={(v) => {
                    const next = highlights.map((h, i) =>
                      i === index ? { ...h, icon: v } : h
                    )
                    onChange({ ...section, highlights: next })
                  }}
                />
              </Field>
            </div>
          </div>
        ))}
      </div>

      <div className="cms-home__card-head" style={{ marginTop: '1rem' }}>
        <h3 className="cms-home__card-title">Facts</h3>
      </div>
      <div className="cms-home__list">
        {facts.map((item, index) => (
          <div key={item.id || index} className="cms-home__card">
            <div className="cms-home__grid">
              <Field label="Value">
                <TextInput
                  value={item.value}
                  onChange={(v) => {
                    const next = facts.map((f, i) =>
                      i === index ? { ...f, value: v } : f
                    )
                    onChange({ ...section, facts: next })
                  }}
                />
              </Field>
              <Field label="Label">
                <TextInput
                  value={item.label}
                  onChange={(v) => {
                    const next = facts.map((f, i) =>
                      i === index ? { ...f, label: v } : f
                    )
                    onChange({ ...section, facts: next })
                  }}
                />
              </Field>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function WhyChooseUsEditor({ section, onChange }) {
  const highlights = section.highlights || []
  const reasons = section.reasons || []

  return (
    <>
      <div className="cms-home__grid">
        <Field label="Title">
          <TextInput
            value={section.title}
            onChange={(v) => onChange({ ...section, title: v })}
          />
        </Field>
        <CmsImageField
          label="Section image"
          value={section.image?.src}
          altValue={section.image?.alt || ''}
          onChange={(v) =>
            onChange({ ...section, image: { ...section.image, src: v } })
          }
          onAltChange={(v) =>
            onChange({ ...section, image: { ...section.image, alt: v } })
          }
        />
        <Field label="Intro" full>
          <TextArea
            value={section.intro}
            onChange={(v) => onChange({ ...section, intro: v })}
          />
        </Field>
        <Field label="CTA label">
          <TextInput
            value={section.cta?.label}
            onChange={(v) => onChange({ ...section, cta: { ...section.cta, label: v } })}
          />
        </Field>
        <Field label="CTA href">
          <TextInput
            value={section.cta?.href}
            onChange={(v) => onChange({ ...section, cta: { ...section.cta, href: v } })}
          />
        </Field>
      </div>
      <p className="cms-home__hint">
        Use <code>{'{LOCATION_DELIVERY}'}</code> in a reason text to inject location delivery
        copy.
      </p>

      <div className="cms-home__card-head" style={{ marginTop: '1rem' }}>
        <h3 className="cms-home__card-title">Reasons</h3>
      </div>
      <div className="cms-home__list">
        {reasons.map((item, index) => (
          <div key={item.id || index} className="cms-home__card">
            <div className="cms-home__grid">
              <Field label="Title">
                <TextInput
                  value={item.title}
                  onChange={(v) => {
                    const next = reasons.map((r, i) =>
                      i === index ? { ...r, title: v } : r
                    )
                    onChange({ ...section, reasons: next })
                  }}
                />
              </Field>
              <Field label="Text" full>
                <TextArea
                  value={item.text}
                  onChange={(v) => {
                    const next = reasons.map((r, i) =>
                      i === index ? { ...r, text: v } : r
                    )
                    onChange({ ...section, reasons: next })
                  }}
                />
              </Field>
            </div>
          </div>
        ))}
      </div>

      <div className="cms-home__card-head" style={{ marginTop: '1rem' }}>
        <h3 className="cms-home__card-title">Highlights</h3>
      </div>
      <div className="cms-home__list">
        {highlights.map((item, index) => (
          <div key={item.id || index} className="cms-home__card">
            <div className="cms-home__grid">
              <Field label="Label">
                <TextInput
                  value={item.label}
                  onChange={(v) => {
                    const next = highlights.map((h, i) =>
                      i === index ? { ...h, label: v } : h
                    )
                    onChange({ ...section, highlights: next })
                  }}
                />
              </Field>
              <Field label="Icon">
                <TextInput
                  value={item.icon}
                  onChange={(v) => {
                    const next = highlights.map((h, i) =>
                      i === index ? { ...h, icon: v } : h
                    )
                    onChange({ ...section, highlights: next })
                  }}
                />
              </Field>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function ConsultationEditor({ section, onChange }) {
  return (
    <div className="cms-home__grid">
      <Field label="Title" full>
        <TextInput
          value={section.title}
          onChange={(v) => onChange({ ...section, title: v })}
        />
      </Field>
      <Field label="Body text" full>
        <TextArea
          value={section.text}
          onChange={(v) => onChange({ ...section, text: v })}
        />
      </Field>
      <CmsImageField
        label="Section image"
        value={section.image?.src}
        altValue={section.image?.alt || ''}
        onChange={(v) =>
          onChange({ ...section, image: { ...section.image, src: v } })
        }
        onAltChange={(v) =>
          onChange({ ...section, image: { ...section.image, alt: v } })
        }
      />
      <Field label="Badge">
        <TextInput
          value={section.badge}
          onChange={(v) => onChange({ ...section, badge: v })}
        />
      </Field>
      <Field label="Card title">
        <TextInput
          value={section.cardTitle}
          onChange={(v) => onChange({ ...section, cardTitle: v })}
        />
      </Field>
      <Field label="Card text" full>
        <TextArea
          value={section.cardText}
          onChange={(v) => onChange({ ...section, cardText: v })}
        />
      </Field>
      <Field label="Submit label">
        <TextInput
          value={section.submitLabel}
          onChange={(v) => onChange({ ...section, submitLabel: v })}
        />
      </Field>
      <Field label="Email label">
        <TextInput
          value={section.emailLabel}
          onChange={(v) => onChange({ ...section, emailLabel: v })}
        />
      </Field>
      <Field label="Email placeholder" full>
        <TextInput
          value={section.emailPlaceholder}
          onChange={(v) => onChange({ ...section, emailPlaceholder: v })}
        />
      </Field>
    </div>
  )
}
