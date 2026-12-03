'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsWorkError,
  fetchCmsWork,
  saveCmsWorkDocument,
  saveCmsWorkSection,
  selectCmsWorkData,
  selectCmsWorkError,
  selectCmsWorkSaveStatus,
  selectCmsWorkStatus,
} from '../../../store/slices/cms/cmsWorkSlice'
import AppIcon from '../../../components/AppIcon'
import { useToast } from '../../../components/toast/ToastProvider'
import { apiErrorMessage, apiSuccessMessage } from '../../../lib/apiMessage'
import { WORK_CMS_SECTIONS } from '../../config/workSections'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsImageField from '../CmsImageField'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsEmptyState from '../CmsEmptyState'
import CmsPagination, { CMS_PAGE_SIZE_OPTIONS } from '../CmsPagination'
import { scrollCmsToSelector } from '../../utils/cmsScroll'
import '../../styles/CmsHome.css'

const SECTION_META = WORK_CMS_SECTIONS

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

export default function WorkContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const work = useAppSelector(selectCmsWorkData)
  const saveStatus = useAppSelector(selectCmsWorkSaveStatus)
  const error = useAppSelector(selectCmsWorkError)
  const loadStatus = useAppSelector(selectCmsWorkStatus)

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
    dispatch(fetchCmsWork())
  }, [dispatch])

  useEffect(() => {
    if (work) {
      setDraft(structuredClone(work))
    }
  }, [work])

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
    dispatch(clearCmsWorkError())
    const result = await dispatch(
      saveCmsWorkDocument({
        title: draft.title || 'Work Page',
        status: draft.status || 'published',
        data: draft,
      })
    )
    if (saveCmsWorkDocument.fulfilled.match(result)) {
      const msg = apiSuccessMessage(result.payload, 'Work page saved.')
      setMessage(msg)
      toast.success(msg, 'Saved')
    } else {
      toast.error(apiErrorMessage(result.payload || error))
    }
  }

  async function handleSaveSection(sectionId) {
    if (!draft?.sections?.[sectionId]) return
    setMessage('')
    dispatch(clearCmsWorkError())
    const result = await dispatch(
      saveCmsWorkSection({
        sectionId,
        section: draft.sections[sectionId],
      })
    )
    if (saveCmsWorkSection.fulfilled.match(result)) {
      const msg = apiSuccessMessage(result.payload, 'Work section saved.')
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
            <h2 className="cms-panel__title">Work page content</h2>
            <p className="cms-home__intro">
              Edit text and images for each Work page section. Structure is fixed, so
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
        {error && !contentLoading ? (
          <p className="cms-home__status is-error">
            {error}
          </p>
        ) : null}
      </div>

      <div className="cms-home__tabs-bar">
        <div
          className="cms-home__btn-group"
          role="tablist"
          aria-label="Work sections"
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
                id={`work-tab-${sectionId}`}
                aria-selected={isActive}
                aria-controls={`work-panel-${sectionId}`}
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

      {!contentLoading && draft ? (
        <div className="cms-home__grid">
          <Field label="SEO title">
            <TextInput
              value={draft?.seo?.title || ''}
              onChange={(v) =>
                setDraft((prev) => {
                  if (!prev) return prev
                  return {
                    ...prev,
                    seo: { ...(prev.seo || {}), title: v },
                  }
                })
              }
            />
          </Field>
          <Field label="SEO description" full>
            <TextArea
              value={draft?.seo?.description || ''}
              onChange={(v) =>
                setDraft((prev) => {
                  if (!prev) return prev
                  return {
                    ...prev,
                    seo: { ...(prev.seo || {}), description: v },
                  }
                })
              }
            />
          </Field>
        </div>
      ) : null}

      {contentLoading ? (
        <CmsContentAreaLoader
          label={tabLoading ? 'Loading section' : 'Loading work content'}
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">Work content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load the work page content. Please refresh and try again. If the issue continues, contact your administrator.'}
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
            id={`work-panel-${sectionId}`}
            aria-labelledby={`work-tab-${sectionId}`}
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
            {sectionId === 'intro' && (
              <IntroEditor
                section={section}
                onChange={(next) => updateSection('intro', next)}
              />
            )}
            {sectionId === 'engagements' && (
              <EngagementsEditor
                section={section}
                onChange={(next) => updateSection('engagements', next)}
              />
            )}
            {sectionId === 'testimonials' && (
              <TestimonialsEditor
                section={section}
                onChange={(next) => updateSection('testimonials', next)}
              />
            )}
            {sectionId === 'cta' && (
              <CtaEditor
                section={section}
                onChange={(next) => updateSection('cta', next)}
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
        Hero images
      </h4>
      {shots.map((shot, index) => (
        <div key={shot.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <CmsImageField
            label={`Shot ${index + 1}`}
            folder="work"
            value={shot.src}
            altValue={shot.alt}
            onChange={(src) => updateShot(index, { src })}
            onAltChange={(alt) => updateShot(index, { alt })}
          />
          <Field label="Variant">
            <TextInput
              value={shot.variant}
              onChange={(v) => updateShot(index, { variant: v })}
            />
          </Field>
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

function IntroEditor({ section, onChange }) {
  const common = section.common || {}
  const items = common.items || []
  const gallery = section.gallery || []

  function updateCommon(patch) {
    onChange({ ...section, common: { ...common, ...patch } })
  }

  function updateItem(index, patch) {
    const next = items.map((item, i) => (i === index ? { ...item, ...patch } : item))
    updateCommon({ items: next })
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
            value={section.text}
            onChange={(v) => onChange({ ...section, text: v })}
          />
        </Field>
      </div>

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Common
      </h4>
      <div className="cms-home__grid">
        <Field label="Common eyebrow">
          <TextInput
            value={common.eyebrow}
            onChange={(v) => updateCommon({ eyebrow: v })}
          />
        </Field>
        <Field label="Common title">
          <TextInput
            value={common.title}
            onChange={(v) => updateCommon({ title: v })}
          />
        </Field>
      </div>
      {items.map((item, index) => (
        <div key={index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Item title">
            <TextInput
              value={item.title}
              onChange={(v) => updateItem(index, { title: v })}
            />
          </Field>
          <Field label="Item text" full>
            <TextArea
              value={item.text}
              onChange={(v) => updateItem(index, { text: v })}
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
            folder="work"
            value={photo.src}
            altValue={photo.alt}
            onChange={(src) => updateGallery(index, { src })}
            onAltChange={(alt) => updateGallery(index, { alt })}
          />
          <Field label="Variant">
            <TextInput
              value={photo.variant}
              onChange={(v) => updateGallery(index, { variant: v })}
            />
          </Field>
        </div>
      ))}
    </>
  )
}

function newEngagementId() {
  return `engagement-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`
}

function EngagementsEditor({ section, onChange }) {
  const items = section.items || []
  const [pendingDelete, setPendingDelete] = useState(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIndex = (safePage - 1) * limit
  const endIndex = Math.min(startIndex + limit, total)
  const pagedItems = items.slice(startIndex, endIndex)

  function updateItem(index, patch) {
    const next = items.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, items: next })
  }

  function updateField(itemIndex, fieldIndex, patch) {
    const item = items[itemIndex]
    const fields = item.fields || []
    const nextFields = fields.map((field, i) =>
      i === fieldIndex ? { ...field, ...patch } : field
    )
    updateItem(itemIndex, { fields: nextFields })
  }

  function addEngagement() {
    const id = newEngagementId()
    onChange({
      ...section,
      items: [
        ...items,
        {
          id,
          client: '',
          focus: '',
          tag: '',
          note: '',
          image: { src: '', alt: '' },
          fields: [
            { label: 'Engagement', text: '' },
            { label: 'Scope', text: '' },
          ],
        },
      ],
    })
    scrollCmsToSelector(`[data-cms-item="${id}"]`)
  }

  function confirmRemoveEngagement() {
    if (pendingDelete == null) return
    onChange({
      ...section,
      items: items.filter((_, i) => i !== pendingDelete.index),
    })
    setPendingDelete(null)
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
        <Field label="Lead" full>
          <TextArea
            value={section.lead}
            onChange={(v) => onChange({ ...section, lead: v })}
          />
        </Field>
      </div>

      <div className="cms-home__tabpanel-head" style={{ marginTop: '1.25rem' }}>
        <h4 className="cms-home__tabpanel-title">Engagements</h4>
        <div className="cms-home__actions">
          <span className="cms-home__section-meta">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
          <button
            type="button"
            className="cms-shell__btn cms-shell__btn--primary"
            onClick={addEngagement}
          >
            <span>Add engagement</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:plus" size={13} />
            </span>
          </button>
        </div>
      </div>
      {pagedItems.map((item, localIndex) => {
        const index = startIndex + localIndex
        return (
        <div
          key={item.id || index}
          className="cms-home__repeatable"
          data-cms-item={item.id || `engagement-${index}`}
        >
          <div className="cms-home__tabpanel-head">
            <h4 className="cms-home__tabpanel-title">
              <span className="cms-home__item-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              {item.client?.trim() ||
                item.focus?.trim() ||
                `Engagement ${String(index + 1).padStart(2, '0')}`}
            </h4>
            <button
              type="button"
              className="cms-home__danger-btn"
              onClick={() =>
                setPendingDelete({
                  index,
                  label:
                    item.client?.trim() ||
                    item.focus?.trim() ||
                    `Engagement ${String(index + 1).padStart(2, '0')}`,
                })
              }
            >
              <span>Delete</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <AppIcon icon="lucide:trash-2" size={13} />
              </span>
            </button>
          </div>
          <div className="cms-home__grid">
            <Field label="Client">
              <TextInput
                value={item.client}
                onChange={(v) => updateItem(index, { client: v })}
              />
            </Field>
            <Field label="Focus">
              <TextInput
                value={item.focus}
                onChange={(v) => updateItem(index, { focus: v })}
              />
            </Field>
            <Field label="Tag">
              <TextInput
                value={item.tag}
                onChange={(v) => updateItem(index, { tag: v })}
              />
            </Field>
            <Field label="Note" full>
              <TextArea
                value={item.note}
                onChange={(v) => updateItem(index, { note: v })}
              />
            </Field>
            <CmsImageField
              label="Image"
              folder="work"
              value={item.image?.src}
              altValue={item.image?.alt}
              onChange={(src) =>
                updateItem(index, { image: { ...item.image, src } })
              }
              onAltChange={(alt) =>
                updateItem(index, { image: { ...item.image, alt } })
              }
            />
          </div>
          {(item.fields || []).map((field, fieldIndex) => (
            <div
              key={fieldIndex}
              className="cms-home__grid"
              style={{ marginTop: '0.75rem' }}
            >
              <Field label="Field label">
                <TextInput
                  value={field.label}
                  onChange={(v) => updateField(index, fieldIndex, { label: v })}
                />
              </Field>
              <Field label="Field text" full>
                <TextArea
                  value={field.text}
                  onChange={(v) => updateField(index, fieldIndex, { text: v })}
                />
              </Field>
            </div>
          ))}
        </div>
        )
      })}

      <CmsPagination
        page={safePage}
        totalPages={totalPages}
        total={total}
        limit={limit}
        rangeStart={total === 0 ? 0 : startIndex + 1}
        rangeEnd={endIndex}
        pageSizeOptions={CMS_PAGE_SIZE_OPTIONS}
        itemLabel="engagements"
        onPageChange={(nextPage) => setPage(nextPage)}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit)
          setPage(1)
        }}
        scrollOnChange={false}
      />

      {items.length === 0 ? (
        <CmsEmptyState
          icon="lucide:folder-kanban"
          title="No engagements yet"
          description="Add an engagement to highlight recent client work."
        />
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete engagement"
        description={
          pendingDelete ? (
            <>
              This will remove <strong>{pendingDelete.label}</strong> from the
              editor. Save the section afterward to publish the change.
            </>
          ) : null
        }
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmRemoveEngagement}
      />
    </>
  )
}

function newTestimonialId() {
  return `testimonial-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`
}

function TestimonialsEditor({ section, onChange }) {
  const items = section.items || []
  const [pendingDelete, setPendingDelete] = useState(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIndex = (safePage - 1) * limit
  const endIndex = Math.min(startIndex + limit, total)
  const pagedItems = items.slice(startIndex, endIndex)

  function updateItem(index, patch) {
    const next = items.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, items: next })
  }

  function addTestimonial() {
    const id = newTestimonialId()
    onChange({
      ...section,
      items: [
        ...items,
        {
          id,
          quote: '',
          name: '',
          role: '',
        },
      ],
    })
    scrollCmsToSelector(`[data-cms-item="${id}"]`)
  }

  function confirmRemoveTestimonial() {
    if (pendingDelete == null) return
    onChange({
      ...section,
      items: items.filter((_, i) => i !== pendingDelete.index),
    })
    setPendingDelete(null)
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
      </div>

      <div className="cms-home__tabpanel-head" style={{ marginTop: '1.25rem' }}>
        <h4 className="cms-home__tabpanel-title">Testimonials</h4>
        <div className="cms-home__actions">
          <span className="cms-home__section-meta">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
          <button
            type="button"
            className="cms-shell__btn cms-shell__btn--primary"
            onClick={addTestimonial}
          >
            <span>Add testimonial</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:plus" size={13} />
            </span>
          </button>
        </div>
      </div>
      {pagedItems.map((item, localIndex) => {
        const index = startIndex + localIndex
        return (
        <div
          key={item.id || index}
          className="cms-home__repeatable"
          data-cms-item={item.id || `testimonial-${index}`}
        >
          <div className="cms-home__tabpanel-head">
            <h4 className="cms-home__tabpanel-title">
              <span className="cms-home__item-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              {item.name?.trim() ||
                `Testimonial ${String(index + 1).padStart(2, '0')}`}
            </h4>
            <button
              type="button"
              className="cms-home__danger-btn"
              onClick={() =>
                setPendingDelete({
                  index,
                  label:
                    item.name?.trim() ||
                    `Testimonial ${String(index + 1).padStart(2, '0')}`,
                })
              }
            >
              <span>Delete</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <AppIcon icon="lucide:trash-2" size={13} />
              </span>
            </button>
          </div>
          <div className="cms-home__grid">
            <Field label="Quote" full>
              <TextArea
                value={item.quote}
                onChange={(v) => updateItem(index, { quote: v })}
              />
            </Field>
            <Field label="Name">
              <TextInput
                value={item.name}
                onChange={(v) => updateItem(index, { name: v })}
              />
            </Field>
            <Field label="Role">
              <TextInput
                value={item.role}
                onChange={(v) => updateItem(index, { role: v })}
              />
            </Field>
          </div>
        </div>
        )
      })}

      <CmsPagination
        page={safePage}
        totalPages={totalPages}
        total={total}
        limit={limit}
        rangeStart={total === 0 ? 0 : startIndex + 1}
        rangeEnd={endIndex}
        pageSizeOptions={CMS_PAGE_SIZE_OPTIONS}
        itemLabel="testimonials"
        onPageChange={(nextPage) => setPage(nextPage)}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit)
          setPage(1)
        }}
        scrollOnChange={false}
      />

      {items.length === 0 ? (
        <CmsEmptyState
          icon="lucide:quote"
          title="No testimonials yet"
          description="Add a testimonial to feature client feedback."
        />
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete testimonial"
        description={
          pendingDelete ? (
            <>
              This will remove <strong>{pendingDelete.label}</strong> from the
              editor. Save the section afterward to publish the change.
            </>
          ) : null
        }
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmRemoveTestimonial}
      />
    </>
  )
}

function CtaEditor({ section, onChange }) {
  return (
    <div className="cms-home__grid">
      <Field label="Title" full>
        <TextInput
          value={section.title}
          onChange={(v) => onChange({ ...section, title: v })}
        />
      </Field>
      <Field label="Text" full>
        <TextArea
          value={section.text}
          onChange={(v) => onChange({ ...section, text: v })}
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
      <Field label="CTA href">
        <TextInput
          value={section.cta?.href}
          onChange={(v) =>
            onChange({ ...section, cta: { ...section.cta, href: v } })
          }
        />
      </Field>
    </div>
  )
}
