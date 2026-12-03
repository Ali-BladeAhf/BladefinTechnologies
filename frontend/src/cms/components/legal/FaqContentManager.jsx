'use client'

import { useEffect, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsLegalError,
  fetchCmsLegalDocument,
  saveCmsLegalDocument,
  selectCmsLegalDoc,
  selectCmsLegalError,
  selectCmsLegalSaveStatus,
  selectCmsLegalStatus,
} from '../../../store/slices/cms/cmsLegalSlice'
import { getLegalDocument } from '../../config/legalDocuments'
import { useToast } from '../../../components/toast/ToastProvider'
import { apiErrorMessage, apiSuccessMessage } from '../../../lib/apiMessage'
import '../../styles/CmsHome.css'
import {
  Field,
  TextArea,
  TextInput,
  slugifyId,
  uniqueSectionId,
} from './cmsFieldHelpers'
import FaqIconField from './FaqIconField'
import SectionNavDropdown from './SectionNavDropdown'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import { scrollCmsToSelector } from '../../utils/cmsScroll'

const DOC = getLegalDocument('faq')
const CONTENT_KEY = DOC.key

function emptyItem() {
  return {
    id: '',
    heading: '',
    icon: '',
    body: [{ type: 'paragraph', text: '' }],
  }
}

function normalizeDraft(doc) {
  const data = structuredClone(doc?.data || {})
  return {
    title: doc?.title || DOC.titleDefault,
    status: doc?.status || 'published',
    data: {
      slug: data.slug || 'faq',
      title: data.title || DOC.titleDefault,
      effectiveDate: data.effectiveDate ?? null,
      version: data.version || '',
      metaDescription: data.metaDescription || '',
      sections: Array.isArray(data.sections)
        ? data.sections.map((s) => ({
            id: s.id || '',
            heading: s.heading || '',
            icon: s.icon || '',
            body:
              Array.isArray(s.body) && s.body.length
                ? s.body
                : [{ type: 'paragraph', text: '' }],
          }))
        : [],
    },
  }
}

export default function FaqContentManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const serverDoc = useAppSelector(selectCmsLegalDoc(CONTENT_KEY))
  const loadStatus = useAppSelector(selectCmsLegalStatus(CONTENT_KEY))
  const saveStatus = useAppSelector(selectCmsLegalSaveStatus)
  const error = useAppSelector(selectCmsLegalError)

  const [draft, setDraft] = useState(null)
  const [message, setMessage] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const {
    activeId: activeIndex,
    setActiveId: setActiveIndex,
    selectTab,
    tabLoading,
    pageLoading,
    contentLoading,
    loadFailed,
  } = useCmsContentLoader({
    hasData: Boolean(draft),
    loadStatus,
    initialTabId: 0,
  })

  useEffect(() => {
    dispatch(fetchCmsLegalDocument(CONTENT_KEY))
  }, [dispatch])

  useEffect(() => {
    if (serverDoc) {
      setDraft(normalizeDraft(serverDoc))
    }
  }, [serverDoc])

  function updateData(patch) {
    setDraft((prev) => (prev ? { ...prev, data: { ...prev.data, ...patch } } : prev))
  }

  function updateSection(index, patch) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) =>
        i === index ? { ...s, ...patch } : s
      )
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function updateAnswer(index, text) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) => {
        if (i !== index) return s
        const body = [...(s.body || [])]
        const first = body[0] || { type: 'paragraph', text: '' }
        body[0] = { ...first, type: 'paragraph', text }
        return { ...s, body }
      })
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function addSection() {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = [...prev.data.sections, emptyItem()]
      return { ...prev, data: { ...prev.data, sections } }
    })
    setActiveIndex((prev) => (draft?.data?.sections?.length ?? 0))
    scrollCmsToSelector('[data-cms-item="faq-active-section"]')
  }

  function confirmRemoveSection() {
    if (pendingDelete == null) return
    const index = pendingDelete.index
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.filter((_, i) => i !== index)
      return { ...prev, data: { ...prev.data, sections } }
    })
    setActiveIndex((prev) =>
      Math.max(0, Math.min(prev, (draft?.data?.sections?.length || 1) - 2)),
    )
    setPendingDelete(null)
  }

  function moveSection(index, delta) {
    setDraft((prev) => {
      if (!prev) return prev
      const next = index + delta
      if (next < 0 || next >= prev.data.sections.length) return prev
      const sections = [...prev.data.sections]
      const [item] = sections.splice(index, 1)
      sections.splice(next, 0, item)
      return { ...prev, data: { ...prev.data, sections } }
    })
    setActiveIndex((prev) => prev + delta)
  }

  async function handleSave() {
    if (!draft) return
    setMessage('')
    dispatch(clearCmsLegalError())

    const sections = draft.data.sections.map((s, index) => {
      const heading = s.heading?.trim() || `Question ${index + 1}`
      const id = uniqueSectionId(
        s.id?.trim() || slugifyId(heading, 'faq'),
        draft.data.sections,
        index
      )
      const answer = s.body?.[0]?.text ?? ''
      return {
        id,
        heading,
        ...(s.icon?.trim() ? { icon: s.icon.trim() } : {}),
        body: [{ type: 'paragraph', text: answer }],
      }
    })

    const payloadData = {
      ...draft.data,
      title: draft.data.title || DOC.titleDefault,
      sections,
    }

    const result = await dispatch(
      saveCmsLegalDocument({
        key: CONTENT_KEY,
        title: draft.title || DOC.titleDefault,
        status: draft.status || 'published',
        data: payloadData,
      })
    )

    if (saveCmsLegalDocument.fulfilled.match(result)) {
      const msg = apiSuccessMessage(result.payload, 'FAQ saved.')
      setMessage(msg)
      toast.success(msg, 'Saved')
    } else {
      toast.error(apiErrorMessage(result.payload || error))
    }
  }

  const sections = draft?.data?.sections || []
  const active = sections[activeIndex] || null

  return (
    <div className="cms-home">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">FAQ page content</h2>
            <p className="cms-home__intro">
              Edit questions and answers shown on the public FAQ page. Changes
              appear on /faq after you save.
            </p>
          </div>
          <div className="cms-home__actions">
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={addSection}
              disabled={!draft || contentLoading}
            >
              <span>Add question</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <AppIcon icon="lucide:plus" size={13} />
              </span>
            </button>
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={handleSave}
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

      {contentLoading ? (
        <CmsContentAreaLoader
          label={tabLoading ? 'Loading section' : 'Loading FAQ content'}
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">FAQ content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load the FAQ page content. Please refresh and try again. If the issue continues, contact your administrator.'}
          </p>
        </div>
      ) : null}

      {!contentLoading && draft ? (
        <>
          <article className="cms-home__tabpanel cms-panel">
            <div className="cms-home__tabpanel-head">
              <h3 className="cms-home__tabpanel-title">Document</h3>
              <span className="cms-home__section-meta">Page metadata</span>
            </div>
            <div className="cms-home__grid">
              <Field label="Page title" full>
                <TextInput
                  value={draft.data.title}
                  onChange={(v) => {
                    updateData({ title: v })
                    setDraft((prev) => (prev ? { ...prev, title: v } : prev))
                  }}
                />
              </Field>
              <Field label="Version">
                <TextInput
                  value={draft.data.version}
                  onChange={(v) => updateData({ version: v })}
                />
              </Field>
              <Field label="Meta description" full>
                <TextArea
                  value={draft.data.metaDescription}
                  onChange={(v) => updateData({ metaDescription: v })}
                />
              </Field>
            </div>
          </article>

          <SectionNavDropdown
            heading="Questions"
            description="Choose a question to edit its answer, section id, and icon. Add or reorder questions with the actions above and in the editor panel."
            label="Question"
            ariaLabel="FAQ questions"
            value={activeIndex}
            onChange={(next) => selectTab(Number(next))}
            options={sections.map((section, index) => {
              const heading =
                section.heading?.trim() ||
                section.id ||
                `Question ${index + 1}`
              return {
                value: index,
                label:
                  heading.length > 56 ? `${heading.slice(0, 56)}…` : heading,
              }
            })}
          />

          {active ? (
            <article
              className="cms-home__tabpanel cms-panel"
              role="tabpanel"
              data-cms-item="faq-active-section"
            >
              <div className="cms-home__tabpanel-head">
                <h3 className="cms-home__tabpanel-title">
                  Question {activeIndex + 1}
                </h3>
                <div className="cms-home__actions">
                  <button
                    type="button"
                    className="cms-home__ghost-btn is-move-up"
                    onClick={() => moveSection(activeIndex, -1)}
                    disabled={activeIndex === 0}
                  >
                    <span>Move up</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:arrow-up" size={13} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className="cms-home__ghost-btn is-move-down"
                    onClick={() => moveSection(activeIndex, 1)}
                    disabled={activeIndex >= sections.length - 1}
                  >
                    <span>Move down</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:arrow-down" size={13} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className="cms-home__danger-btn"
                    onClick={() =>
                      setPendingDelete({
                        index: activeIndex,
                        label: active.heading?.trim() || `Question ${activeIndex + 1}`,
                      })
                    }
                    disabled={sections.length <= 1}
                  >
                    <span>Delete</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:trash-2" size={13} />
                    </span>
                  </button>
                </div>
              </div>

              <div className="cms-home__grid">
                <Field label="Question" full>
                  <TextInput
                    value={active.heading}
                    onChange={(v) => updateSection(activeIndex, { heading: v })}
                    onBlur={() => {
                      if (!active.id?.trim() && active.heading?.trim()) {
                        updateSection(activeIndex, {
                          id: uniqueSectionId(
                            slugifyId(active.heading, 'faq'),
                            sections,
                            activeIndex
                          ),
                        })
                      }
                    }}
                  />
                </Field>
                <div className="cms-faq-id-icon-row">
                  <Field label="Section id">
                    <TextInput
                      value={active.id}
                      onChange={(v) => updateSection(activeIndex, { id: v })}
                    />
                  </Field>
                  <FaqIconField
                    sectionId={active.id}
                    value={active.icon}
                    onChange={(v) => updateSection(activeIndex, { icon: v })}
                  />
                </div>
                <Field label="Answer" full>
                  <TextArea
                    value={active.body?.[0]?.text || ''}
                    onChange={(v) => updateAnswer(activeIndex, v)}
                  />
                </Field>
              </div>
            </article>
          ) : null}

          {!sections.length ? (
            <CmsEmptyState
              icon="lucide:circle-help"
              title="No questions yet"
              description="Add a question to grow the FAQ list."
            />
          ) : null}
        </>
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete FAQ item"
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
        onConfirm={confirmRemoveSection}
      />
    </div>
  )
}
