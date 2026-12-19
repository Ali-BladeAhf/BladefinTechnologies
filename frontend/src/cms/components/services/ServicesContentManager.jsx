'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import AppIcon from '../../../components/AppIcon'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsServicesError,
  fetchCmsServices,
  selectCmsServices,
  selectCmsServicesError,
  selectCmsServicesSaveStatus,
  selectCmsServicesStatus,
  updateCmsService,
} from '../../../store/slices/cms/cmsServicesSlice'
import { useToast } from '../../../components/toast/ToastProvider'
import { apiErrorMessage, apiSuccessMessage } from '../../../lib/apiMessage'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsImageField from '../CmsImageField'
import ServiceIconField from './ServiceIconField'
import SectionNavDropdown from '../legal/SectionNavDropdown'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsEmptyState from '../CmsEmptyState'
import '../../styles/CmsHome.css'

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

function paragraphsToText(paragraphs) {
  return Array.isArray(paragraphs) ? paragraphs.join('\n\n') : ''
}

function textToParagraphs(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}

function normalizeSectionImages(section = {}) {
  const images = Array.isArray(section.images) ? [...section.images] : []
  while (images.length < 2) {
    images.push({ src: '', alt: '' })
  }
  return {
    ...section,
    eyebrow: section.eyebrow || '',
    title: section.title || '',
    paragraphs: Array.isArray(section.paragraphs) ? section.paragraphs : [],
    gallery: section.gallery || '',
    images: images.slice(0, 2).map((img) => ({
      src: img?.src || '',
      alt: img?.alt || '',
    })),
  }
}

function normalizeService(service) {
  const clone = structuredClone(service || {})
  clone.logo = clone.logo || { src: '', alt: '' }
  clone.icon = clone.icon || ''
  clone.heroImage = clone.heroImage || { src: '', alt: '' }
  clone.signals = Array.isArray(clone.signals) ? clone.signals : []
  while (clone.signals.length < 3) {
    clone.signals.push({ label: '', detail: '' })
  }
  clone.overview = normalizeSectionImages(clone.overview)
  clone.delivery = normalizeSectionImages(clone.delivery)
  clone.approach = clone.approach || {
    eyebrow: '',
    title: '',
    text: '',
    ctaLabel: '',
    deliveryLabel: '',
    closing: [],
    items: [],
    next: { eyebrow: '', title: '', paragraphs: [] },
  }
  clone.approach.items = Array.isArray(clone.approach.items)
    ? clone.approach.items
    : []
  clone.approach.closing = Array.isArray(clone.approach.closing)
    ? clone.approach.closing
    : []
  clone.approach.next = clone.approach.next || {
    eyebrow: '',
    title: '',
    paragraphs: [],
  }
  return clone
}

const EDITOR_TABS = [
  { id: 'hero', label: 'Hero' },
  { id: 'media', label: 'Media' },
  { id: 'overview', label: 'Overview' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'approach', label: 'Approach' },
]

export default function ServicesContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const items = useAppSelector(selectCmsServices)
  const loadStatus = useAppSelector(selectCmsServicesStatus)
  const saveStatus = useAppSelector(selectCmsServicesSaveStatus)
  const error = useAppSelector(selectCmsServicesError)

  const [activeId, setActiveId] = useState('')
  const [draft, setDraft] = useState(null)
  const [message, setMessage] = useState('')

  const sorted = useMemo(
    () => [...(items || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [items],
  )

  const hasList =
    sorted.length > 0 || loadStatus === 'succeeded' || loadStatus === 'failed'
  const {
    activeId: editorTab,
    selectTab: selectEditorTab,
    tabLoading,
    pageLoading,
    contentLoading,
  } = useCmsContentLoader({
    hasData: hasList,
    loadStatus,
    initialTabId: 'hero',
  })

  useEffect(() => {
    dispatch(fetchCmsServices())
  }, [dispatch])

  useEffect(() => {
    if (!sorted.length) {
      setActiveId('')
      setDraft(null)
      return
    }
    const stillThere = sorted.some((s) => String(s._id) === String(activeId))
    if (!activeId || !stillThere) {
      setActiveId(String(sorted[0]._id))
    }
  }, [sorted, activeId])

  useEffect(() => {
    const current = sorted.find((s) => String(s._id) === String(activeId))
    setDraft(current ? normalizeService(current) : null)
    setMessage('')
    dispatch(clearCmsServicesError())
  }, [activeId, sorted, dispatch])

  function updateDraft(patch) {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev))
  }

  function updateNested(key, patch) {
    setDraft((prev) => {
      if (!prev) return prev
      return { ...prev, [key]: { ...(prev[key] || {}), ...patch } }
    })
  }

  function updateSectionImage(sectionKey, index, patch) {
    setDraft((prev) => {
      if (!prev) return prev
      const section = normalizeSectionImages(prev[sectionKey])
      const images = section.images.map((img, i) =>
        i === index ? { ...img, ...patch } : img,
      )
      return { ...prev, [sectionKey]: { ...section, images } }
    })
  }

  function updateSignal(index, patch) {
    setDraft((prev) => {
      if (!prev) return prev
      const signals = prev.signals.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      )
      return { ...prev, signals }
    })
  }

  function updateApproachItem(index, patch) {
    setDraft((prev) => {
      if (!prev) return prev
      const itemsNext = prev.approach.items.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      )
      return {
        ...prev,
        approach: { ...prev.approach, items: itemsNext },
      }
    })
  }

  async function handleSave() {
    if (!draft?._id) return
    setMessage('')
    dispatch(clearCmsServicesError())

    const payload = {
      title: draft.title,
      slug: draft.slug,
      eyebrow: draft.eyebrow,
      titleInk: draft.titleInk,
      titleAccent: draft.titleAccent,
      summary: draft.summary,
      text: draft.text,
      ctaLabel: draft.ctaLabel,
      path: draft.path || `/services/${draft.slug}`,
      panelImage: draft.panelImage || '',
      icon: draft.icon || '',
      heroImage: {
        src: draft.heroImage?.src || '',
        alt: draft.heroImage?.alt || '',
      },
      logo: {
        src: '',
        alt: '',
      },
      signals: (draft.signals || [])
        .filter((s) => s.label?.trim() || s.detail?.trim())
        .map((s) => ({
          label: s.label || '',
          detail: s.detail || '',
        })),
      overview: {
        ...draft.overview,
        paragraphs: Array.isArray(draft.overview.paragraphs)
          ? draft.overview.paragraphs
          : textToParagraphs(draft.overview.paragraphsText),
        images: (draft.overview.images || []).map((img) => ({
          src: img?.src || '',
          alt: img?.alt || '',
        })),
      },
      delivery: {
        ...draft.delivery,
        paragraphs: Array.isArray(draft.delivery.paragraphs)
          ? draft.delivery.paragraphs
          : textToParagraphs(draft.delivery.paragraphsText),
        images: (draft.delivery.images || []).map((img) => ({
          src: img?.src || '',
          alt: img?.alt || '',
        })),
      },
      approach: {
        ...draft.approach,
        closing: Array.isArray(draft.approach.closing)
          ? draft.approach.closing
          : String(draft.approach.closingText || '')
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean),
        next: {
          ...(draft.approach.next || {}),
          paragraphs: Array.isArray(draft.approach.next?.paragraphs)
            ? draft.approach.next.paragraphs
            : textToParagraphs(draft.approach.nextParagraphsText),
        },
      },
      order: draft.order ?? 0,
      status: draft.status || 'published',
    }

    // Prefer explicit textarea buffers when present
    if (draft.overviewParagraphsText != null) {
      payload.overview.paragraphs = textToParagraphs(draft.overviewParagraphsText)
    }
    if (draft.deliveryParagraphsText != null) {
      payload.delivery.paragraphs = textToParagraphs(draft.deliveryParagraphsText)
    }
    if (draft.approachNextParagraphsText != null) {
      payload.approach.next.paragraphs = textToParagraphs(
        draft.approachNextParagraphsText,
      )
    }
    if (draft.approachClosingText != null) {
      payload.approach.closing = String(draft.approachClosingText)
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
    }

    const result = await dispatch(
      updateCmsService({ id: draft._id, data: payload }),
    )
    if (updateCmsService.fulfilled.match(result)) {
      const msg = apiSuccessMessage(result.payload, 'Service saved.')
      setMessage(msg)
      toast.success(msg, 'Saved')
    } else {
      toast.error(apiErrorMessage(result.payload || error))
    }
  }

  const navOptions = sorted.map((service) => ({
    value: String(service._id),
    label: service.title || service.slug || 'Untitled service',
  }))

  return (
    <div className="cms-home">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">Services</h2>
            <p className="cms-home__intro">
              Manage practice-area pages that appear under Services. Keep titles,
              messaging, and imagery aligned with how each offering is presented
              to enterprise clients.
            </p>
          </div>
          <div className="cms-home__actions">
            {draft?.slug ? (
              <Link
                href={`/services/${draft.slug}`}
                className="cms-shell__btn cms-shell__btn--primary"
                target="_blank"
                rel="noreferrer"
              >
                <span>View page</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <AppIcon icon="lucide:external-link" size={13} />
                </span>
              </Link>
            ) : null}
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={handleSave}
              disabled={!draft || contentLoading || saveStatus === 'loading'}
            >
              <span>{saveStatus === 'loading' ? 'Saving…' : 'Save service'}</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
          </div>
        </div>
        {error && !contentLoading ? (
          <p className="cms-home__status is-error">
            {error}
          </p>
        ) : null}
      </div>

      {sorted.length ? (
        <SectionNavDropdown
          heading="Practice areas"
          description="Select a service offering to review and refine its public page content."
          label="Service"
          ariaLabel="Practice areas"
          value={activeId}
          onChange={setActiveId}
          options={navOptions}
        />
      ) : null}

      {sorted.length || contentLoading ? (
        <div className="cms-services-sections">
          <div className="cms-services-sections__head">
            <h3 className="cms-home__tabpanel-title">Page sections</h3>
            <p className="cms-home__intro cms-services-sections__desc">
              Move between hero, media, overview, delivery, and approach to
              update this offering.
            </p>
          </div>
          <div className="cms-home__tabs-bar">
            <div
              className="cms-home__btn-group"
              role="tablist"
              aria-label="Page sections"
            >
              {EDITOR_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={editorTab === tab.id}
                  className={`cms-home__btn-group-item${
                    editorTab === tab.id ? ' is-active' : ''
                  }`}
                  onClick={() => selectEditorTab(tab.id)}
                  disabled={pageLoading || (tabLoading && editorTab !== tab.id)}
                >
                  <span className="cms-home__tab-label">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {contentLoading ? (
        <CmsContentAreaLoader
          label={tabLoading ? 'Loading section' : 'Loading services'}
        />
      ) : null}

      {!contentLoading &&
      !sorted.length &&
      (loadStatus === 'succeeded' || loadStatus === 'failed') ? (
        <CmsEmptyState
          icon="lucide:layers"
          title="No services yet"
          description="Import seed data or create services to populate this section."
        />
      ) : null}

      {!contentLoading && draft ? (
        <>
          {editorTab === 'hero' ? (
            <article className="cms-home__tabpanel cms-panel">
              <div className="cms-home__tabpanel-head">
                <h3 className="cms-home__tabpanel-title">Hero</h3>
                <span className="cms-home__section-meta">
                  Title, summary, and signals on the service hero
                </span>
              </div>
              <div className="cms-home__grid">
                <Field label="Title">
                  <TextInput
                    value={draft.title}
                    onChange={(v) => updateDraft({ title: v })}
                  />
                </Field>
                <Field label="Slug">
                  <TextInput
                    value={draft.slug}
                    onChange={(v) =>
                      updateDraft({
                        slug: v,
                        path: `/services/${v}`,
                      })
                    }
                  />
                </Field>
                <Field label="Eyebrow">
                  <TextInput
                    value={draft.eyebrow}
                    onChange={(v) => updateDraft({ eyebrow: v })}
                  />
                </Field>
                <Field label="Title ink">
                  <TextInput
                    value={draft.titleInk}
                    onChange={(v) => updateDraft({ titleInk: v })}
                  />
                </Field>
                <Field label="Title accent">
                  <TextInput
                    value={draft.titleAccent}
                    onChange={(v) => updateDraft({ titleAccent: v })}
                  />
                </Field>
                <Field label="CTA label">
                  <TextInput
                    value={draft.ctaLabel}
                    onChange={(v) => updateDraft({ ctaLabel: v })}
                  />
                </Field>
                <div className="cms-home__field--full">
                  <ServiceIconField
                    slug={draft.slug}
                    value={draft.icon || ''}
                    onChange={(icon) => updateDraft({ icon })}
                  />
                </div>
                <Field label="Card summary" full>
                  <TextArea
                    value={draft.summary}
                    onChange={(v) => updateDraft({ summary: v })}
                  />
                </Field>
                <Field label="Hero text" full>
                  <TextArea
                    value={draft.text}
                    onChange={(v) => updateDraft({ text: v })}
                  />
                </Field>
                {draft.signals.map((signal, index) => (
                  <div key={`signal-${index}`} className="cms-home__field--full">
                    <p className="cms-home__section-meta">Signal {index + 1}</p>
                    <div className="cms-home__grid">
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
                  </div>
                ))}
              </div>
            </article>
          ) : null}

          {editorTab === 'media' ? (
            <article className="cms-home__tabpanel cms-panel">
              <div className="cms-home__tabpanel-head">
                <h3 className="cms-home__tabpanel-title">Images</h3>
                <span className="cms-home__section-meta">
                  Hero image for the service page right column, and the panel
                  image used on home service cards
                </span>
              </div>
              <div className="cms-home__grid">
                <CmsImageField
                  label="Hero image"
                  folder="services"
                  value={draft.heroImage?.src || ''}
                  altValue={draft.heroImage?.alt || ''}
                  onChange={(v) =>
                    updateDraft({
                      heroImage: { ...(draft.heroImage || {}), src: v },
                    })
                  }
                  onAltChange={(v) =>
                    updateDraft({
                      heroImage: { ...(draft.heroImage || {}), alt: v },
                    })
                  }
                />
                <CmsImageField
                  label="Panel image"
                  folder="services"
                  value={draft.panelImage || ''}
                  showAlt={false}
                  onChange={(v) => updateDraft({ panelImage: v })}
                />
              </div>
            </article>
          ) : null}

          {editorTab === 'overview' ? (
            <article className="cms-home__tabpanel cms-panel">
              <div className="cms-home__tabpanel-head">
                <h3 className="cms-home__tabpanel-title">Overview</h3>
                <span className="cms-home__section-meta">
                  Practice focus copy and the two stacked images on the public
                  page (blank lines separate paragraphs)
                </span>
              </div>
              <div className="cms-home__grid">
                <Field label="Eyebrow">
                  <TextInput
                    value={draft.overview.eyebrow}
                    onChange={(v) => updateNested('overview', { eyebrow: v })}
                  />
                </Field>
                <Field label="Title" full>
                  <TextInput
                    value={draft.overview.title}
                    onChange={(v) => updateNested('overview', { title: v })}
                  />
                </Field>
                <Field label="Paragraphs" full>
                  <TextArea
                    value={
                      draft.overviewParagraphsText ??
                      paragraphsToText(draft.overview.paragraphs)
                    }
                    onChange={(v) =>
                      updateDraft({ overviewParagraphsText: v })
                    }
                  />
                </Field>
                {(draft.overview.images || []).map((image, imageIndex) => (
                  <CmsImageField
                    key={`overview-image-${imageIndex}`}
                    label={`Overview image ${imageIndex + 1}`}
                    folder="services"
                    value={image.src || ''}
                    altValue={image.alt || ''}
                    onChange={(v) =>
                      updateSectionImage('overview', imageIndex, { src: v })
                    }
                    onAltChange={(v) =>
                      updateSectionImage('overview', imageIndex, { alt: v })
                    }
                  />
                ))}
              </div>
            </article>
          ) : null}

          {editorTab === 'delivery' ? (
            <article className="cms-home__tabpanel cms-panel">
              <div className="cms-home__tabpanel-head">
                <h3 className="cms-home__tabpanel-title">Delivery</h3>
                <span className="cms-home__section-meta">
                  Delivery copy and the two stacked images on the public page.
                  blank lines separate paragraphs
                </span>
              </div>
              <div className="cms-home__grid">
                <Field label="Eyebrow">
                  <TextInput
                    value={draft.delivery.eyebrow}
                    onChange={(v) => updateNested('delivery', { eyebrow: v })}
                  />
                </Field>
                <Field label="Title" full>
                  <TextInput
                    value={draft.delivery.title}
                    onChange={(v) => updateNested('delivery', { title: v })}
                  />
                </Field>
                <Field label="Paragraphs" full>
                  <TextArea
                    value={
                      draft.deliveryParagraphsText ??
                      paragraphsToText(draft.delivery.paragraphs)
                    }
                    onChange={(v) =>
                      updateDraft({ deliveryParagraphsText: v })
                    }
                  />
                </Field>
                {(draft.delivery.images || []).map((image, imageIndex) => (
                  <CmsImageField
                    key={`delivery-image-${imageIndex}`}
                    label={`Delivery image ${imageIndex + 1}`}
                    folder="services"
                    value={image.src || ''}
                    altValue={image.alt || ''}
                    onChange={(v) =>
                      updateSectionImage('delivery', imageIndex, { src: v })
                    }
                    onAltChange={(v) =>
                      updateSectionImage('delivery', imageIndex, { alt: v })
                    }
                  />
                ))}
              </div>
            </article>
          ) : null}

          {editorTab === 'approach' ? (
            <article className="cms-home__tabpanel cms-panel">
              <div className="cms-home__tabpanel-head">
                <h3 className="cms-home__tabpanel-title">Approach</h3>
                <span className="cms-home__section-meta">
                  Approach copy, delivery cards, and closing CTA
                </span>
              </div>
              <div className="cms-home__grid">
                <Field label="Eyebrow">
                  <TextInput
                    value={draft.approach.eyebrow}
                    onChange={(v) => updateNested('approach', { eyebrow: v })}
                  />
                </Field>
                <Field label="Delivery label">
                  <TextInput
                    value={draft.approach.deliveryLabel}
                    onChange={(v) =>
                      updateNested('approach', { deliveryLabel: v })
                    }
                  />
                </Field>
                <Field label="Title" full>
                  <TextInput
                    value={draft.approach.title}
                    onChange={(v) => updateNested('approach', { title: v })}
                  />
                </Field>
                <Field label="Intro text" full>
                  <TextArea
                    value={draft.approach.text}
                    onChange={(v) => updateNested('approach', { text: v })}
                  />
                </Field>
                <Field label="CTA label">
                  <TextInput
                    value={draft.approach.ctaLabel}
                    onChange={(v) => updateNested('approach', { ctaLabel: v })}
                  />
                </Field>
                <Field label="Closing lines (one per line)" full>
                  <TextArea
                    value={
                      draft.approachClosingText ??
                      (draft.approach.closing || []).join('\n')
                    }
                    onChange={(v) => updateDraft({ approachClosingText: v })}
                  />
                </Field>

                {(draft.approach.items || []).map((item, index) => (
                  <div
                    key={`approach-item-${index}`}
                    className="cms-home__field--full"
                  >
                    <p className="cms-home__section-meta">
                      Approach card {index + 1}
                    </p>
                    <div className="cms-home__grid">
                      <Field label="Title" full>
                        <TextInput
                          value={item.title}
                          onChange={(v) =>
                            updateApproachItem(index, { title: v })
                          }
                        />
                      </Field>
                      <Field label="Text" full>
                        <TextArea
                          value={item.text}
                          onChange={(v) =>
                            updateApproachItem(index, { text: v })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}

                <p className="cms-home__section-meta cms-home__field--full">
                  What comes next
                </p>
                <Field label="Next eyebrow">
                  <TextInput
                    value={draft.approach.next?.eyebrow || ''}
                    onChange={(v) =>
                      updateNested('approach', {
                        next: { ...(draft.approach.next || {}), eyebrow: v },
                      })
                    }
                  />
                </Field>
                <Field label="Next title" full>
                  <TextInput
                    value={draft.approach.next?.title || ''}
                    onChange={(v) =>
                      updateNested('approach', {
                        next: { ...(draft.approach.next || {}), title: v },
                      })
                    }
                  />
                </Field>
                <Field label="Next paragraphs" full>
                  <TextArea
                    value={
                      draft.approachNextParagraphsText ??
                      paragraphsToText(draft.approach.next?.paragraphs)
                    }
                    onChange={(v) =>
                      updateDraft({ approachNextParagraphsText: v })
                    }
                  />
                </Field>
              </div>
            </article>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
