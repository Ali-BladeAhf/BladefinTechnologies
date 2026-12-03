'use client'

import { useEffect, useMemo, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsIndustriesError,
  fetchCmsIndustries,
  saveCmsIndustriesDocument,
  saveCmsIndustriesSection,
  selectCmsIndustriesData,
  selectCmsIndustriesError,
  selectCmsIndustriesSaveStatus,
  selectCmsIndustriesStatus,
} from '../../../store/slices/cms/cmsIndustriesSlice'
import { INDUSTRIES_CMS_SECTIONS } from '../../config/industriesSections'
import { useToast } from '../../../components/toast/ToastProvider'
import { apiErrorMessage, apiSuccessMessage } from '../../../lib/apiMessage'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsImageField from '../CmsImageField'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsEmptyState from '../CmsEmptyState'
import CmsPagination from '../CmsPagination'
import { scrollCmsToSelector } from '../../utils/cmsScroll'
import '../../styles/CmsHome.css'

const SECTION_META = INDUSTRIES_CMS_SECTIONS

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

export default function IndustriesContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const industries = useAppSelector(selectCmsIndustriesData)
  const saveStatus = useAppSelector(selectCmsIndustriesSaveStatus)
  const error = useAppSelector(selectCmsIndustriesError)
  const loadStatus = useAppSelector(selectCmsIndustriesStatus)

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
    dispatch(fetchCmsIndustries())
  }, [dispatch])

  useEffect(() => {
    if (industries) {
      setDraft(structuredClone(industries))
    }
  }, [industries])

  const tabs = useMemo(() => SECTION_META, [])

  function sectionDataKey(tabId) {
    const meta = SECTION_META.find((s) => s.id === tabId)
    return meta?.dataKey || tabId
  }

  function updateSection(sectionId, updater) {
    const dataKey = sectionDataKey(sectionId)
    setDraft((prev) => {
      if (!prev) return prev
      const current = prev.sections?.[dataKey] || { id: dataKey }
      const nextSection =
        typeof updater === 'function' ? updater(current) : { ...current, ...updater }
      return {
        ...prev,
        sections: {
          ...(prev.sections || {}),
          [dataKey]: nextSection,
        },
      }
    })
  }

  async function handleSaveAll() {
    if (!draft) return
    setMessage('')
    dispatch(clearCmsIndustriesError())
    const result = await dispatch(
      saveCmsIndustriesDocument({
        title: draft.title || 'Industries Page',
        status: draft.status || 'published',
        data: draft,
      })
    )
    if (saveCmsIndustriesDocument.fulfilled.match(result)) {
      const msg = apiSuccessMessage(result.payload, 'Industries page saved.')
      setMessage(msg)
      toast.success(msg, 'Saved')
    } else {
      toast.error(apiErrorMessage(result.payload || error))
    }
  }

  async function handleSaveSection(sectionId) {
    const dataKey = sectionDataKey(sectionId)
    if (!draft?.sections?.[dataKey]) return
    setMessage('')
    dispatch(clearCmsIndustriesError())
    const result = await dispatch(
      saveCmsIndustriesSection({
        sectionId: dataKey,
        section: draft.sections[dataKey],
      })
    )
    if (saveCmsIndustriesSection.fulfilled.match(result)) {
      const msg = apiSuccessMessage(
        result.payload,
        'Industries section saved.',
      )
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
            <h2 className="cms-panel__title">Industries page content</h2>
            <p className="cms-home__intro">
              Edit text and images for each Industries page section. Structure is
              fixed, so you can update existing content, then save your changes.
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
          aria-label="Industries sections"
        >
          {tabs.map((tab) => {
            const isActive = activeId === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`industries-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`industries-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                className={`cms-home__btn-group-item${isActive ? ' is-active' : ''}`}
                onClick={() => selectTab(tab.id)}
                disabled={pageLoading || (tabLoading && !isActive)}
              >
                <span className="cms-home__tab-label">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {contentLoading ? (
        <CmsContentAreaLoader
          label={tabLoading ? 'Loading section' : 'Loading industries content'}
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">Industries content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load the industries page content. Please refresh and try again. If the issue continues, contact your administrator.'}
          </p>
        </div>
      ) : null}

      {!contentLoading && draft
        ? tabs.map((tab) => {
            const dataKey = sectionDataKey(tab.id)
            const section = draft.sections?.[dataKey]
            if (!section || activeId !== tab.id) return null

            return (
              <article
                key={tab.id}
                className="cms-home__tabpanel cms-panel"
                role="tabpanel"
                id={`industries-panel-${tab.id}`}
                aria-labelledby={`industries-tab-${tab.id}`}
              >
                <div className="cms-home__tabpanel-head">
                  <h3 className="cms-home__tabpanel-title">{tab.label}</h3>
                  <span className="cms-home__section-meta">Edit content</span>
                </div>

                {tab.id === 'hero' && (
                  <HeroEditor
                    section={section}
                    onChange={(next) => updateSection('hero', next)}
                  />
                )}
                {tab.id === 'serve' && (
                  <ServeEditor
                    section={section}
                    onChange={(next) => updateSection('serve', next)}
                  />
                )}
                {tab.id === 'footer' && (
                  <FooterEditor
                    section={section}
                    onChange={(next) => updateSection('footer', next)}
                  />
                )}

                <div className="cms-home__actions" style={{ marginTop: '1rem' }}>
                  <button
                    type="button"
                    className="cms-shell__btn cms-shell__btn--primary"
                    onClick={() => handleSaveSection(tab.id)}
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
  const focusAreas = section.focusAreas || []

  function updateShot(index, patch) {
    const next = shots.map((item, i) => (i === index ? { ...item, ...patch } : item))
    onChange({ ...section, shots: next })
  }

  function updateFocus(index, patch) {
    const next = focusAreas.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    )
    onChange({ ...section, focusAreas: next })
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
            folder="industries"
            value={shot.src}
            altValue={shot.alt}
            onChange={(src) => updateShot(index, { src })}
            onAltChange={(alt) => updateShot(index, { alt })}
          />
          <Field label="Variant (one / two / three)">
            <TextInput
              value={shot.variant}
              onChange={(v) => updateShot(index, { variant: v })}
            />
          </Field>
        </div>
      ))}

      <h4 className="cms-home__tabpanel-title" style={{ marginTop: '1.25rem' }}>
        Focus areas
      </h4>
      {focusAreas.map((area, index) => (
        <div key={area.id || index} className="cms-home__grid" style={{ marginTop: '0.75rem' }}>
          <Field label="Label">
            <TextInput
              value={area.label}
              onChange={(v) => updateFocus(index, { label: v })}
            />
          </Field>
          <Field label="Detail">
            <TextInput
              value={area.detail}
              onChange={(v) => updateFocus(index, { detail: v })}
            />
          </Field>
        </div>
      ))}
    </>
  )
}

const SERVE_CARD_PAGE_SIZES = [10, 20, 50, 100]
const RATIO_LETTERS = 'abcdefghijkl'

function newItemId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`
}

function ServeEditor({ section, onChange }) {
  const leads = section.leads || []
  const industries = section.industries || []
  const [cardPage, setCardPage] = useState(1)
  const [cardPageSize, setCardPageSize] = useState(10)
  const [pendingDelete, setPendingDelete] = useState(null)

  const cardTotalPages = Math.max(1, Math.ceil(industries.length / cardPageSize) || 1)
  const safeCardPage = Math.min(cardPage, cardTotalPages)
  const cardStart = (safeCardPage - 1) * cardPageSize
  const pagedIndustries = industries.slice(cardStart, cardStart + cardPageSize)

  useEffect(() => {
    setCardPage((prev) => Math.min(prev, Math.max(1, Math.ceil(industries.length / cardPageSize) || 1)))
  }, [industries.length, cardPageSize])

  function updateLead(index, value) {
    const next = leads.map((item, i) => (i === index ? value : item))
    onChange({ ...section, leads: next })
  }

  function updateIndustry(index, patch) {
    const next = industries.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    )
    onChange({ ...section, industries: next })
  }

  function addIndustry() {
    const id = newItemId('industry')
    const next = [
      ...industries,
      {
        id,
        title: '',
        text: '',
        image: '',
        alt: '',
        ratio: RATIO_LETTERS[industries.length % RATIO_LETTERS.length],
      },
    ]
    onChange({ ...section, industries: next })
    setCardPage(Math.ceil(next.length / cardPageSize) || 1)
    scrollCmsToSelector(`[data-cms-item="${id}"]`)
  }

  function confirmRemoveIndustry() {
    if (pendingDelete == null) return
    const index = pendingDelete.index
    const next = industries.filter((_, i) => i !== index)
    onChange({ ...section, industries: next })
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

      <div className="cms-home__tabpanel-head" style={{ marginTop: '1.25rem' }}>
        <h4 className="cms-home__tabpanel-title">Industry cards</h4>
        <div className="cms-home__actions">
          <span className="cms-home__section-meta">
            {industries.length
              ? `${cardStart + 1}–${Math.min(cardStart + cardPageSize, industries.length)} of ${industries.length}`
              : '0 cards'}
          </span>
          <button
            type="button"
            className="cms-shell__btn cms-shell__btn--primary"
            onClick={addIndustry}
          >
            <span>Add card</span>
            <span className="cms-shell__btn-icon" aria-hidden="true">
              <AppIcon icon="lucide:plus" size={13} />
            </span>
          </button>
        </div>
      </div>
      {pagedIndustries.map((item, pageIndex) => {
        const index = cardStart + pageIndex
        return (
          <div
            key={item.id || index}
            className="cms-home__repeatable"
            data-cms-item={item.id || `card-${index}`}
          >
            <div className="cms-home__tabpanel-head">
              <h4 className="cms-home__tabpanel-title">
                <span className="cms-home__item-index" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {item.title?.trim() || `Card ${index + 1}`}
              </h4>
              <button
                type="button"
                className="cms-home__danger-btn"
                onClick={() =>
                  setPendingDelete({
                    index,
                    label: item.title?.trim() || `Card ${index + 1}`,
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
              <Field label="Title">
                <TextInput
                  value={item.title}
                  onChange={(v) => updateIndustry(index, { title: v })}
                />
              </Field>
              <Field label="Ratio (a–l)">
                <TextInput
                  value={item.ratio}
                  onChange={(v) => updateIndustry(index, { ratio: v })}
                />
              </Field>
              <Field label="Text" full>
                <TextArea
                  value={item.text}
                  onChange={(v) => updateIndustry(index, { text: v })}
                />
              </Field>
              <CmsImageField
                label="Card image"
                folder="industries"
                value={item.image}
                altValue={item.alt}
                onChange={(image) => updateIndustry(index, { image })}
                onAltChange={(alt) => updateIndustry(index, { alt })}
              />
            </div>
          </div>
        )
      })}

      {industries.length === 0 ? (
        <CmsEmptyState
          icon="lucide:building-2"
          title="No industry cards yet"
          description="Add a card to showcase an industry on the public site."
        />
      ) : null}

      {industries.length > 0 ? (
        <CmsPagination
          page={safeCardPage}
          totalPages={cardTotalPages}
          total={industries.length}
          limit={cardPageSize}
          rangeStart={
            industries.length === 0 ? 0 : (safeCardPage - 1) * cardPageSize + 1
          }
          rangeEnd={Math.min(industries.length, safeCardPage * cardPageSize)}
          pageSizeOptions={SERVE_CARD_PAGE_SIZES}
          itemLabel="cards"
          onPageChange={setCardPage}
          onLimitChange={(next) => {
            setCardPageSize(next)
            setCardPage(1)
          }}
        />
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete industry card"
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
        onConfirm={confirmRemoveIndustry}
      />
    </>
  )
}

function FooterEditor({ section, onChange }) {
  return (
    <div className="cms-home__grid">
      <Field label="Footer text" full>
        <TextArea
          value={section.footerText}
          onChange={(v) => onChange({ ...section, footerText: v })}
        />
      </Field>
      <Field label="Footer note" full>
        <TextArea
          value={section.footerNote}
          onChange={(v) => onChange({ ...section, footerNote: v })}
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
