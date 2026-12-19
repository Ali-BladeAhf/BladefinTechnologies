'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import AppIcon from '../../../components/AppIcon'
import DialogCloseButton from '../../../components/DialogCloseButton'
import CareersRoleCard from '../../../components/CareersRoleCard'
import '../../../styles/DialogCloseButton.css'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearJobsError,
  createCmsJob,
  deleteCmsJob,
  fetchCmsJobs,
  selectCmsJobs,
  selectCmsJobsStatus,
  selectJobsError,
  selectJobsSaveStatus,
  updateCmsJob,
} from '../../../store/slices/jobsSlice'
import JobLogoPicker from './JobLogoPicker'
import {
  CLIP_STYLE_OPTIONS,
  normalizeClipStyle,
  resolveJobClipStyle,
} from '../../../content/clipPaths'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsBtnSpinner from '../CmsBtnSpinner'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import { CmsContentAreaLoader } from '../CmsLoader'
import '../../styles/CmsHome.css'

const GENDER_OPTIONS = ['Male', 'Female']

const VISIBILITY_FILTER_OPTIONS = [
  { value: 'all', label: 'All roles' },
  { value: 'live', label: 'On website' },
  { value: 'hidden', label: 'Not on website' },
]

const CLIP_FILTER_OPTIONS = [
  { value: 'all', label: 'All clips' },
  ...CLIP_STYLE_OPTIONS.map((option) => ({
    value: String(option.value),
    label: option.label,
  })),
]

/** Matches a typical Careers card blurb length (see Azure seed example). */
const CARD_TEXT_MAX_LENGTH =
  'Azure Cloud Engineer. Design secure landing zones, integrations, and production operations for US enterprise Microsoft estates.'
    .length

const EMPTY_JOB = {
  title: '',
  slug: '',
  department: '',
  location: '',
  employmentType: 'full-time',
  text: '',
  description: '',
  logo: '',
  experience: '',
  vacancies: '',
  gender: '',
  offset: false,
  clipStyle: '',
  /** New jobs stay CMS-only until published from the list */
  isOpen: false,
  order: 0,
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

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

function FormSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select…',
  getOptionLabel = (option) => String(option),
  getOptionValue = (option) => option,
  fieldClassName = '',
  /** Prefer opening upward (e.g. Clip style near modal footer) */
  preferDropUp = false,
}) {
  const [open, setOpen] = useState(false)
  const [dropUp, setDropUp] = useState(preferDropUp)
  const rootRef = useRef(null)
  const listId = useId()
  const filled = value != null && value !== ''
  const selectedLabel = filled
    ? getOptionLabel(
        options.find((option) => getOptionValue(option) === value) ?? value,
      )
    : placeholder

  function measurePlacement() {
    if (preferDropUp) {
      setDropUp(true)
      return
    }
    const node = rootRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    setDropUp(spaceBelow < 220 && spaceAbove > spaceBelow)
  }

  useEffect(() => {
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    if (!open) return undefined
    measurePlacement()
    window.addEventListener('resize', measurePlacement)
    return () => window.removeEventListener('resize', measurePlacement)
  }, [open, preferDropUp])

  return (
    <div
      ref={rootRef}
      className={`cms-home__field cms-home__field--select${
        fieldClassName ? ` ${fieldClassName}` : ''
      }${filled ? ' is-filled' : ''}${open ? ' is-open' : ''}${
        dropUp && open ? ' is-dropup' : ''
      }`}
    >
      <button
        id={id}
        type="button"
        className="cms-home__input cms-home__select-trigger cms-job-logo-picker__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (open) {
            setOpen(false)
            return
          }
          measurePlacement()
          setOpen(true)
        }}
      >
        <span className="cms-job-logo-picker__trigger-main">
          <span
            className={`cms-home__select-value${filled ? '' : ' is-placeholder'}`}
          >
            {selectedLabel}
          </span>
        </span>
        <AppIcon
          icon="lucide:chevron-down"
          className="cms-home__select-chevron"
          size={16}
          strokeWidth={2.2}
        />
      </button>
      <span className="cms-home__label">{label}</span>

      {open ? (
        <ul
          id={listId}
          className={`cms-home__select-menu${dropUp ? ' is-dropup' : ''}`}
          role="listbox"
          aria-label={label}
        >
          {options.map((option) => {
            const optionValue = getOptionValue(option)
            const selected = value === optionValue
            return (
              <li key={String(optionValue)} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`cms-home__select-option${
                    selected ? ' is-selected' : ''
                  }`}
                  onClick={() => {
                    onChange(optionValue)
                    setOpen(false)
                  }}
                >
                  {getOptionLabel(option)}
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}

function GenderSelect({ value, onChange }) {
  return (
    <FormSelect
      id="roles-gender"
      label="Gender"
      value={value}
      onChange={onChange}
      options={GENDER_OPTIONS}
      placeholder="Select gender"
    />
  )
}

function ClipStyleSelect({ value, onChange }) {
  const selected = CLIP_STYLE_OPTIONS.some(
    (option) => option.value === Number(value),
  )
    ? Number(value)
    : ''

  return (
    <FormSelect
      id="roles-clip-style"
      label="Clip style"
      value={selected}
      onChange={onChange}
      options={CLIP_STYLE_OPTIONS}
      placeholder="Select clip style"
      getOptionLabel={(option) => option.label}
      getOptionValue={(option) => option.value}
      fieldClassName="cms-job-logo-picker__field"
      preferDropUp
    />
  )
}

export default function RolesManager() {
  const dispatch = useAppDispatch()
  const jobs = useAppSelector(selectCmsJobs)
  const loadStatus = useAppSelector(selectCmsJobsStatus)
  const saveStatus = useAppSelector(selectJobsSaveStatus)
  const error = useAppSelector(selectJobsError)

  const [draft, setDraft] = useState(EMPTY_JOB)
  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [mounted, setMounted] = useState(false)
  const [nameQuery, setNameQuery] = useState('')
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [clipFilter, setClipFilter] = useState('all')
  const [pendingDeleteId, setPendingDeleteId] = useState(null)
  const toast = useToast()
  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const query = {}
    const name = nameQuery.trim()
    if (name) query.name = name
    if (visibilityFilter === 'live') query.open = true
    if (visibilityFilter === 'hidden') query.open = false
    if (clipFilter !== 'all') {
      const clipStyle = normalizeClipStyle(clipFilter)
      if (clipStyle != null) query.clipStyle = clipStyle
    }

    const delay = name ? 280 : 0
    const timer = window.setTimeout(() => {
      dispatch(fetchCmsJobs(query))
    }, delay)

    return () => window.clearTimeout(timer)
  }, [dispatch, nameQuery, visibilityFilter, clipFilter])

  useEffect(() => {
    if (!formOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setFormOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [formOpen])

  const sortedJobs = useMemo(
    () =>
      [...(jobs || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [jobs],
  )

  const hasList =
    sortedJobs.length > 0 || loadStatus === 'succeeded' || loadStatus === 'failed'
  const { contentLoading } = useCmsContentLoader({
    hasData: hasList,
    loadStatus,
  })

  const hasActiveFilters =
    Boolean(nameQuery.trim()) ||
    visibilityFilter !== 'all' ||
    clipFilter !== 'all'

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
    setDraft(EMPTY_JOB)
    dispatch(clearJobsError())
  }

  function startCreate() {
    setEditingId(null)
    setDraft({
      ...EMPTY_JOB,
      order: sortedJobs.length,
      clipStyle: '',
    })
    setMessage('')
    dispatch(clearJobsError())
    setFormOpen(true)
  }

  function startEdit(job) {
    setEditingId(job._id)
    setDraft({
      title: job.title || '',
      slug: job.slug || '',
      department: job.department || '',
      location: job.location || '',
      employmentType: job.employmentType || 'full-time',
      text: String(job.text || job.description || '').slice(
        0,
        CARD_TEXT_MAX_LENGTH,
      ),
      description: String(job.description || job.text || '').slice(
        0,
        CARD_TEXT_MAX_LENGTH,
      ),
      logo: job.logo || '',
      experience: job.experience || '',
      vacancies: job.vacancies != null ? String(job.vacancies) : '',
      gender: GENDER_OPTIONS.includes(job.gender) ? job.gender : '',
      offset: false,
      clipStyle: normalizeClipStyle(job.clipStyle) ?? '',
      isOpen: job.isOpen !== false,
      order: job.order ?? 0,
    })
    setMessage('')
    dispatch(clearJobsError())
    setFormOpen(true)
  }

  function updateField(key, value) {
    setDraft((prev) => {
      let nextValue = value
      if (key === 'text') {
        nextValue = String(value ?? '').slice(0, CARD_TEXT_MAX_LENGTH)
      }
      const next = { ...prev, [key]: nextValue }
      if (key === 'title' && !editingId) {
        next.slug = slugify(nextValue)
      }
      if (key === 'text') {
        next.description = nextValue
      }
      return next
    })
  }

  async function handleSave() {
    setMessage('')
    dispatch(clearJobsError())
    if (!draft.title.trim()) {
      setMessage('Title is required.')
      toast.error('Title is required.')
      return
    }
    const slug = draft.slug.trim() || slugify(draft.title)
    if (!slug) {
      setMessage('Slug is required.')
      toast.error('Slug is required.')
      return
    }

    const clipStyle = normalizeClipStyle(draft.clipStyle)

    const cardText = String(draft.text || '').slice(0, CARD_TEXT_MAX_LENGTH)

    const payload = {
      ...draft,
      slug,
      text: cardText,
      description: draft.description || cardText,
      vacancies: String(draft.vacancies || ''),
      offset: false,
      clipStyle,
      // Create always hidden; edit keeps current live/hidden status
      isOpen: editingId ? draft.isOpen !== false : false,
      order: Number(draft.order) || 0,
    }

    const result = editingId
      ? await dispatch(updateCmsJob({ id: editingId, data: payload }))
      : await dispatch(createCmsJob(payload))

    if (
      createCmsJob.fulfilled.match(result) ||
      updateCmsJob.fulfilled.match(result)
    ) {
      const text = editingId
        ? 'The job was updated successfully.'
        : 'The job was added to Open Roles. Use Show to publish it.'
      setMessage(text)
      toast.success(text, editingId ? 'Job updated' : 'Job created')
      setFormOpen(false)
      setEditingId(null)
      setDraft(EMPTY_JOB)
    } else {
      toast.error(
        result.payload || 'The job could not be saved. Please try again.',
      )
    }
  }

  async function handleTogglePublic(job) {
    const nextOpen = job.isOpen === false
    setMessage('')
    dispatch(clearJobsError())
    const result = await dispatch(
      updateCmsJob({
        id: job._id,
        data: { isOpen: nextOpen },
      }),
    )
    if (updateCmsJob.fulfilled.match(result)) {
      const text = nextOpen
        ? `"${job.title}" is now live on the Careers page.`
        : `"${job.title}" was hidden from the public site.`
      setMessage(text)
      toast.success(text, 'Visibility updated')
    } else {
      toast.error(
        result.payload ||
          'Job visibility could not be updated. Please try again.',
      )
    }
  }

  async function confirmDeleteJob() {
    const id = pendingDeleteId
    if (!id) return
    setMessage('')
    dispatch(clearJobsError())
    const result = await dispatch(deleteCmsJob(id))
    if (deleteCmsJob.fulfilled.match(result)) {
      setMessage('Job deleted.')
      toast.success(
        'The job was removed from Open Roles successfully.',
        'Job deleted',
      )
      if (editingId === id) closeForm()
    } else {
      toast.error(
        result.payload || 'The job could not be deleted. Please try again.',
      )
    }
    setPendingDeleteId(null)
  }

  const formModal =
    mounted && formOpen
      ? createPortal(
          <div
            className="cms-job-modal"
            role="presentation"
            onClick={closeForm}
          >
            <div
              className="cms-job-modal__panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cms-job-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <DialogCloseButton
                className="cms-job-modal__close"
                label="Close job form"
                onClick={closeForm}
              />

              <div className="cms-job-modal__body">
                <div className="cms-job-modal__head">
                  <p className="cms-home__section-meta">Open Roles</p>
                  <h3
                    id="cms-job-modal-title"
                    className="cms-job-modal__title"
                  >
                    {editingId ? 'Edit job' : 'New job'}
                  </h3>
                  <p className="cms-job-modal__lead">
                    Fill in the card details for the public Careers page.
                    Clip-path styles follow list order automatically.
                  </p>
                </div>

                {error && formOpen ? (
                  <p
                    className="cms-home__status is-error"
                    style={{ marginBottom: '0.75rem' }}
                  >
                    {error}
                  </p>
                ) : null}

                <div className="cms-home__grid">
                  <Field label="Title">
                    <TextInput
                      value={draft.title}
                      onChange={(v) => updateField('title', v)}
                    />
                  </Field>
                  <Field label="Slug">
                    <TextInput
                      value={draft.slug}
                      onChange={(v) => updateField('slug', v)}
                    />
                  </Field>
                  <Field label="Department">
                    <TextInput
                      value={draft.department}
                      onChange={(v) => updateField('department', v)}
                    />
                  </Field>
                  <Field label="Location">
                    <TextInput
                      value={draft.location}
                      onChange={(v) => updateField('location', v)}
                    />
                  </Field>
                  <Field label="Experience">
                    <TextInput
                      value={draft.experience}
                      onChange={(v) => updateField('experience', v)}
                    />
                  </Field>
                  <Field label="Vacancies">
                    <TextInput
                      value={draft.vacancies}
                      onChange={(v) => updateField('vacancies', v)}
                    />
                  </Field>
                  <GenderSelect
                    value={draft.gender}
                    onChange={(v) => updateField('gender', v)}
                  />
                  <Field label="Order">
                    <TextInput
                      value={draft.order}
                      onChange={(v) => updateField('order', v)}
                    />
                  </Field>
                  <div className="cms-job-modal__card-text">
                    <Field label="Card text" full>
                      <TextArea
                        value={draft.text}
                        maxLength={CARD_TEXT_MAX_LENGTH}
                        onChange={(v) => updateField('text', v)}
                      />
                    </Field>
                    <p
                      className={`cms-job-modal__char-count${
                        String(draft.text || '').length >= CARD_TEXT_MAX_LENGTH
                          ? ' is-max'
                          : ''
                      }`}
                    >
                      {String(draft.text || '').length}/{CARD_TEXT_MAX_LENGTH}
                    </p>
                  </div>
                </div>

                <div className="cms-job-modal__visual-row">
                  <JobLogoPicker
                    value={draft.logo}
                    onChange={(src) => updateField('logo', src)}
                  />
                  <div className="cms-job-logo-picker cms-job-modal__clip-field">
                    <div className="cms-job-logo-picker__head">
                      <h4 className="cms-home__tabpanel-title">Clip style</h4>
                    </div>
                    <ClipStyleSelect
                      value={draft.clipStyle}
                      onChange={(v) => updateField('clipStyle', v)}
                    />
                  </div>
                </div>

                <div className="cms-job-modal__actions">
                  <button
                    type="button"
                    className="cms-home__ghost-btn is-cancel"
                    onClick={closeForm}
                  >
                    <span>Cancel</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:x" size={13} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className="cms-shell__btn cms-shell__btn--primary"
                    onClick={handleSave}
                    disabled={saveStatus === 'loading'}
                    aria-busy={saveStatus === 'loading'}
                  >
                    {saveStatus === 'loading' ? <CmsBtnSpinner /> : null}
                    <span>
                      {saveStatus === 'loading'
                        ? 'Saving…'
                        : editingId
                          ? 'Save job'
                          : 'Create job'}
                    </span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <span className="cms-shell__btn-arrow">→</span>
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div className="cms-roles-page">
      <div className="cms-roles-page__atmosphere" aria-hidden="true" />
      <div className="cms-home cms-roles-page__inner">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">Open Roles</h2>
            <p className="cms-home__intro">
              Preview uses the same Careers cards (3 per row on large screens).
              Create a job, pick a clip style, then use Show when ready to publish.
            </p>
          </div>
          <div className="cms-home__actions">
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={startCreate}
            >
              <span>Add job</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
          </div>
        </div>
        {error && !formOpen ? (
          <p className="cms-home__status is-error">
            {error}
          </p>
        ) : null}
      </div>

      <div className="cms-roles-filters" role="search">
        <div className="cms-roles-filters__search-field">
          <Field label="Job name">
            <TextInput
              value={nameQuery}
              onChange={setNameQuery}
              aria-label="Search job by name"
            />
          </Field>
        </div>
        <FormSelect
          label="Visibility"
          value={visibilityFilter}
          onChange={setVisibilityFilter}
          options={VISIBILITY_FILTER_OPTIONS}
          getOptionLabel={(option) => option.label}
          getOptionValue={(option) => option.value}
          placeholder="All roles"
          fieldClassName="cms-roles-filters__select-field"
        />
        <FormSelect
          label="Clip style"
          value={clipFilter}
          onChange={setClipFilter}
          options={CLIP_FILTER_OPTIONS}
          getOptionLabel={(option) => option.label}
          getOptionValue={(option) => option.value}
          placeholder="All clips"
          fieldClassName="cms-roles-filters__select-field"
        />
      </div>

      <div className="cms-roles-preview">
        {contentLoading ? (
          <CmsContentAreaLoader label="Loading open roles" />
        ) : null}

        {!contentLoading && sortedJobs.length ? (
          <div
            className="cms-roles-preview__grid"
            role="list"
            aria-label="Open roles card preview"
          >
            {sortedJobs.map((job, index) => {
              const clipLabel = resolveJobClipStyle(job, index).label
              return (
                <div
                  key={job._id}
                  className="cms-roles-preview__item"
                  role="listitem"
                >
                  <ul className="cms-roles-preview__card-list">
                    <CareersRoleCard track={job} index={index} />
                  </ul>
                  <div className="cms-roles-preview__toolbar">
                    <p className="cms-roles-preview__meta">
                      <span className="cms-home__section-meta">{clipLabel}</span>
                      <span
                        className="cms-roles-preview__dot"
                        aria-hidden="true"
                      />
                      <span className="cms-home__section-meta">
                        order {job.order ?? index}
                      </span>
                      <span
                        className="cms-roles-preview__dot"
                        aria-hidden="true"
                      />
                      <span
                        className={`cms-roles-preview__status${
                          job.isOpen === false ? ' is-hidden' : ' is-live'
                        }`}
                      >
                        {job.isOpen === false ? 'Not on website' : 'On website'}
                      </span>
                    </p>
                    <div className="cms-roles-preview__actions">
                      <button
                        type="button"
                        className="cms-shell__btn cms-shell__btn--primary"
                        onClick={() => startEdit(job)}
                      >
                        <span>Edit</span>
                        <span className="cms-shell__btn-icon" aria-hidden="true">
                          <AppIcon icon="lucide:pencil" size={13} />
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`cms-home__ghost-btn${
                          job.isOpen === false
                            ? ' is-visibility-show'
                            : ' is-visibility-hide'
                        }`}
                        onClick={() => handleTogglePublic(job)}
                        disabled={saveStatus === 'loading'}
                      >
                        <span>{job.isOpen === false ? 'Show' : 'Hide'}</span>
                        <span className="cms-shell__btn-icon" aria-hidden="true">
                          <AppIcon
                            icon={
                              job.isOpen === false
                                ? 'lucide:eye'
                                : 'lucide:eye-off'
                            }
                            size={13}
                          />
                        </span>
                      </button>
                      <button
                        type="button"
                        className="cms-home__danger-btn"
                        onClick={() => setPendingDeleteId(job._id)}
                      >
                        <span>Delete</span>
                        <span className="cms-shell__btn-icon" aria-hidden="true">
                          <AppIcon icon="lucide:trash-2" size={13} />
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : null}

        {!contentLoading &&
        !sortedJobs.length &&
        (loadStatus === 'succeeded' || loadStatus === 'failed') ? (
          <CmsEmptyState
            icon={hasActiveFilters ? 'lucide:search' : 'lucide:briefcase'}
            title={
              hasActiveFilters ? 'No matching roles' : 'No open roles yet'
            }
            description={
              hasActiveFilters
                ? 'Try adjusting your search or filters to find a role.'
                : 'Add a job to show it on the public Careers page.'
            }
          />
        ) : null}
      </div>

      {formModal}

      <CmsConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Delete open role"
        description="This job will be removed from the public Careers page. This action cannot be undone."
        confirmLabel="Delete"
        busy={saveStatus === 'loading'}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={confirmDeleteJob}
      />
      </div>
    </div>
  )
}
