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
import SectionNavDropdown from './SectionNavDropdown'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import { scrollCmsToSelector } from '../../utils/cmsScroll'

function emptySection() {
  return {
    id: '',
    heading: '',
    body: [{ type: 'paragraph', text: '' }],
  }
}

function emptyBlock(type = 'paragraph') {
  if (type === 'list') return { type: 'list', items: [''] }
  return { type: 'paragraph', text: '' }
}

function normalizeDraft(doc, meta) {
  const data = structuredClone(doc?.data || {})
  return {
    title: doc?.title || meta.titleDefault,
    status: doc?.status || 'published',
    data: {
      slug: data.slug || meta.id,
      title: data.title || meta.titleDefault,
      effectiveDate: data.effectiveDate ?? '',
      version: data.version || '',
      metaDescription: data.metaDescription || '',
      sections: Array.isArray(data.sections)
        ? data.sections.map((s) => ({
            id: s.id || '',
            heading: s.heading ?? '',
            body:
              Array.isArray(s.body) && s.body.length
                ? s.body.map((b) =>
                    b.type === 'list'
                      ? { type: 'list', items: [...(b.items || [''])] }
                      : { type: 'paragraph', text: b.text || '' }
                  )
                : [emptyBlock('paragraph')],
          }))
        : [],
    },
  }
}

/**
 * Shared CMS editor for Privacy / Terms / Cookies documents.
 * @param {{ documentId: 'privacy' | 'terms' | 'cookies' }} props
 */
export default function LegalDocumentManager({ documentId }) {
  const meta = getLegalDocument(documentId)
  const contentKey = meta.key
  const dispatch = useAppDispatch()
  const toast = useToast()
  const serverDoc = useAppSelector(selectCmsLegalDoc(contentKey))
  const loadStatus = useAppSelector(selectCmsLegalStatus(contentKey))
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
    dispatch(fetchCmsLegalDocument(contentKey))
  }, [dispatch, contentKey])

  useEffect(() => {
    if (serverDoc) {
      setDraft(normalizeDraft(serverDoc, meta))
    }
  }, [serverDoc, meta])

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

  function updateBlock(sectionIndex, blockIndex, patch) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) => {
        if (i !== sectionIndex) return s
        const body = s.body.map((b, bi) =>
          bi === blockIndex ? { ...b, ...patch } : b
        )
        return { ...s, body }
      })
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function updateListItem(sectionIndex, blockIndex, itemIndex, value) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) => {
        if (i !== sectionIndex) return s
        const body = s.body.map((b, bi) => {
          if (bi !== blockIndex) return b
          const items = (b.items || []).map((item, ii) =>
            ii === itemIndex ? value : item
          )
          return { ...b, items }
        })
        return { ...s, body }
      })
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function addBlock(sectionIndex, type) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) => {
        if (i !== sectionIndex) return s
        return { ...s, body: [...s.body, emptyBlock(type)] }
      })
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function removeBlock(sectionIndex, blockIndex) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) => {
        if (i !== sectionIndex) return s
        const body = s.body.filter((_, bi) => bi !== blockIndex)
        return { ...s, body: body.length ? body : [emptyBlock('paragraph')] }
      })
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function addListItem(sectionIndex, blockIndex) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) => {
        if (i !== sectionIndex) return s
        const body = s.body.map((b, bi) => {
          if (bi !== blockIndex) return b
          return { ...b, items: [...(b.items || []), ''] }
        })
        return { ...s, body }
      })
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function removeListItem(sectionIndex, blockIndex, itemIndex) {
    setDraft((prev) => {
      if (!prev) return prev
      const sections = prev.data.sections.map((s, i) => {
        if (i !== sectionIndex) return s
        const body = s.body.map((b, bi) => {
          if (bi !== blockIndex) return b
          const items = (b.items || []).filter((_, ii) => ii !== itemIndex)
          return { ...b, items: items.length ? items : [''] }
        })
        return { ...s, body }
      })
      return { ...prev, data: { ...prev.data, sections } }
    })
  }

  function addSection() {
    setDraft((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        data: { ...prev.data, sections: [...prev.data.sections, emptySection()] },
      }
    })
    setActiveIndex((prev) => (draft?.data?.sections?.length ?? 0))
    scrollCmsToSelector('[data-cms-item="legal-active-section"]')
  }

  function confirmPendingDelete() {
    if (pendingDelete == null) return
    const kind = pendingDelete.kind || 'section'

    if (kind === 'section') {
      const index = pendingDelete.index
      setDraft((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          data: {
            ...prev.data,
            sections: prev.data.sections.filter((_, i) => i !== index),
          },
        }
      })
      setActiveIndex((prev) =>
        Math.max(0, Math.min(prev, (draft?.data?.sections?.length || 1) - 2)),
      )
    } else if (kind === 'block') {
      removeBlock(pendingDelete.sectionIndex, pendingDelete.blockIndex)
    } else if (kind === 'item') {
      removeListItem(
        pendingDelete.sectionIndex,
        pendingDelete.blockIndex,
        pendingDelete.itemIndex,
      )
    }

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
      const heading = s.heading ?? ''
      const id = uniqueSectionId(
        s.id?.trim() ||
          (heading.trim() ? slugifyId(heading, meta.id) : `intro-${index + 1}`),
        draft.data.sections,
        index
      )
      const body = (s.body || []).map((b) => {
        if (b.type === 'list') {
          return {
            type: 'list',
            items: (b.items || []).map((item) => String(item)).filter((t) => t.trim()),
          }
        }
        return { type: 'paragraph', text: b.text || '' }
      })
      return { id, heading, body }
    })

    const payloadData = {
      ...draft.data,
      title: draft.data.title || meta.titleDefault,
      effectiveDate: draft.data.effectiveDate || null,
      sections,
    }

    const result = await dispatch(
      saveCmsLegalDocument({
        key: contentKey,
        title: draft.title || meta.titleDefault,
        status: draft.status || 'published',
        data: payloadData,
      })
    )

    if (saveCmsLegalDocument.fulfilled.match(result)) {
      const msg = apiSuccessMessage(
        result.payload,
        `${meta.label} saved.`,
      )
      setMessage(msg)
      toast.success(msg, 'Saved')
    } else {
      toast.error(apiErrorMessage(result.payload || error))
    }
  }

  const sections = draft?.data?.sections || []
  const active = sections[activeIndex] || null
  const cookiesNote = documentId === 'cookies'

  return (
    <div className="cms-home">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">{meta.label} page content</h2>
            <p className="cms-home__intro">
              Edit the {meta.label.toLowerCase()} document shown on{' '}
              {meta.publicPath}. Structure matches the public legal page layout.
              {cookiesNote
                ? ' The live cookie registry table on the public page stays code-driven.'
                : ''}
            </p>
          </div>
          <div className="cms-home__actions">
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={addSection}
              disabled={!draft || contentLoading}
            >
              <span>Add section</span>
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
          label={
            tabLoading
              ? 'Loading section'
              : `Loading ${meta.label.toLowerCase()} content`
          }
        />
      ) : null}

      {loadFailed ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">{meta.label} content unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              `We couldn’t load the ${meta.label.toLowerCase()} content. Please refresh and try again. If the issue continues, contact your administrator.`}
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
          <Field label="Effective date">
            <TextInput
              value={draft.data.effectiveDate || ''}
              onChange={(v) => updateData({ effectiveDate: v })}
            />
          </Field>
          <Field label="Version">
            <TextInput
              value={draft.data.version}
              onChange={(v) => updateData({ version: v })}
            />
          </Field>
          <Field label="Slug">
            <TextInput
              value={draft.data.slug}
              onChange={(v) => updateData({ slug: v })}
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
        heading="Sections"
        description={`Choose a ${meta.label.toLowerCase()} section to edit its heading and body. Add, remove, or reorder sections from the editor panel.`}
        label="Section"
        ariaLabel={`${meta.label} sections`}
        value={activeIndex}
        onChange={(next) => selectTab(Number(next))}
        options={sections.map((section, index) => {
          const heading =
            section.heading?.trim() ||
            (section.id === 'intro' || !section.heading
              ? 'Intro'
              : section.id) ||
            `Section ${index + 1}`
          return {
            value: index,
            label:
              heading.length > 56 ? `${heading.slice(0, 56)}…` : heading,
          }
        })}
      />

      {active && (
        <article
          className="cms-home__tabpanel cms-panel"
          role="tabpanel"
          data-cms-item="legal-active-section"
        >
          <div className="cms-home__tabpanel-head">
            <h3 className="cms-home__tabpanel-title">
              Section {activeIndex + 1}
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
                    kind: 'section',
                    index: activeIndex,
                    label:
                      active.heading?.trim() || `Section ${activeIndex + 1}`,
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
            <Field label="Heading (leave blank for intro)" full>
              <TextInput
                value={active.heading}
                onChange={(v) => updateSection(activeIndex, { heading: v })}
                onBlur={() => {
                  if (!active.id?.trim() && active.heading?.trim()) {
                    updateSection(activeIndex, {
                      id: uniqueSectionId(
                        slugifyId(active.heading, meta.id),
                        sections,
                        activeIndex
                      ),
                    })
                  }
                }}
              />
            </Field>
            <Field label="Section id">
              <TextInput
                value={active.id}
                onChange={(v) => updateSection(activeIndex, { id: v })}
              />
            </Field>
          </div>

          <div className="cms-home__card-head" style={{ marginTop: '1rem' }}>
            <h4 className="cms-home__card-title">Body blocks</h4>
            <div className="cms-home__actions">
              <button
                type="button"
                className="cms-shell__btn cms-shell__btn--primary"
                onClick={() => addBlock(activeIndex, 'paragraph')}
              >
                <span>Add paragraph</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <AppIcon icon="lucide:pilcrow" size={13} />
                </span>
              </button>
              <button
                type="button"
                className="cms-shell__btn cms-shell__btn--primary"
                onClick={() => addBlock(activeIndex, 'list')}
              >
                <span>Add list</span>
                <span className="cms-shell__btn-icon" aria-hidden="true">
                  <AppIcon icon="lucide:list" size={13} />
                </span>
              </button>
            </div>
          </div>

          <div className="cms-home__list">
            {active.body.map((block, blockIndex) => (
              <div key={blockIndex} className="cms-home__card">
                <div className="cms-home__card-head">
                  <h4 className="cms-home__card-title">
                    {block.type === 'list' ? 'List' : 'Paragraph'}{' '}
                    {blockIndex + 1}
                  </h4>
                  <button
                    type="button"
                    className="cms-home__danger-btn"
                    onClick={() =>
                      setPendingDelete({
                        kind: 'block',
                        sectionIndex: activeIndex,
                        blockIndex,
                        label:
                          block.type === 'list'
                            ? `List ${blockIndex + 1}`
                            : `Paragraph ${blockIndex + 1}`,
                      })
                    }
                  >
                    <span>Delete block</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:trash-2" size={13} />
                    </span>
                  </button>
                </div>

                {block.type === 'list' ? (
                  <>
                    {(block.items || []).map((item, itemIndex) => (
                      <div
                        key={itemIndex}
                        className="cms-home__list-item"
                        style={{ marginTop: itemIndex ? '0.75rem' : 0 }}
                      >
                        <div className="cms-home__card-head">
                          <h4 className="cms-home__card-title">
                            Item {itemIndex + 1}
                          </h4>
                          <button
                            type="button"
                            className="cms-home__danger-btn"
                            onClick={() =>
                              setPendingDelete({
                                kind: 'item',
                                sectionIndex: activeIndex,
                                blockIndex,
                                itemIndex,
                                label:
                                  String(item || '').trim().slice(0, 60) ||
                                  `Item ${itemIndex + 1}`,
                              })
                            }
                          >
                            <span>Delete item</span>
                            <span className="cms-shell__btn-icon" aria-hidden="true">
                              <AppIcon icon="lucide:trash-2" size={13} />
                            </span>
                          </button>
                        </div>
                        <div className="cms-home__grid">
                          <Field label="Item text" full>
                            <TextArea
                              value={item}
                              onChange={(v) =>
                                updateListItem(
                                  activeIndex,
                                  blockIndex,
                                  itemIndex,
                                  v
                                )
                              }
                            />
                          </Field>
                        </div>
                      </div>
                    ))}
                    <div className="cms-home__actions" style={{ marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        className="cms-shell__btn cms-shell__btn--primary"
                        onClick={() => addListItem(activeIndex, blockIndex)}
                      >
                        <span>Add list item</span>
                        <span className="cms-shell__btn-icon" aria-hidden="true">
                          <AppIcon icon="lucide:plus" size={13} />
                        </span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="cms-home__grid">
                    <Field label="Paragraph text" full>
                      <TextArea
                        value={block.text}
                        onChange={(v) =>
                          updateBlock(activeIndex, blockIndex, { text: v })
                        }
                      />
                    </Field>
                  </div>
                )}
              </div>
            ))}
          </div>
        </article>
      )}

      {!sections.length && (
        <CmsEmptyState
          icon="lucide:file-text"
          title="No sections yet"
          description="Add a section to build this legal document."
        />
      )}
      </>
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.kind === 'block'
            ? 'Delete block'
            : pendingDelete?.kind === 'item'
              ? 'Delete item'
              : 'Delete section'
        }
        description={
          pendingDelete ? (
            pendingDelete.kind === 'section' ? (
              <>
                This will permanently delete{' '}
                <strong>{pendingDelete.label}</strong> from the document. Save
                afterward to publish the change.
              </>
            ) : (
              <>
                This will delete <strong>{pendingDelete.label}</strong> from
                the document. Save afterward to publish the change.
              </>
            )
          ) : null
        }
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmPendingDelete}
      />
    </div>
  )
}
