'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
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
import '../../styles/CmsHome.css'

const GENDER_OPTIONS = ['Male', 'Female']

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
  isOpen: true,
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

function GenderSelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const listId = useId()
  const filled = Boolean(value)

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

  return (
    <div
      ref={rootRef}
      className={`cms-home__field cms-home__field--select${
        filled ? ' is-filled' : ''
      }${open ? ' is-open' : ''}`}
    >
      <button
        id="roles-gender"
        type="button"
        className="cms-home__input cms-home__select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
      >
        <span
          className={`cms-home__select-value${filled ? '' : ' is-placeholder'}`}
        >
          {value || 'Select gender'}
        </span>
        <AppIcon
          icon="lucide:chevron-down"
          className="cms-home__select-chevron"
          size={16}
          strokeWidth={2.2}
        />
      </button>
      <span className="cms-home__label">Gender</span>

      {open ? (
        <ul
          id={listId}
          className="cms-home__select-menu"
          role="listbox"
          aria-label="Gender"
        >
          {GENDER_OPTIONS.map((option) => {
            const selected = value === option
            return (
              <li key={option} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`cms-home__select-option${
                    selected ? ' is-selected' : ''
                  }`}
                  onClick={() => {
                    onChange(option)
                    setOpen(false)
                  }}
                >
                  {option}
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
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
  const [message, setMessage] = useState('')

  useEffect(() => {
    dispatch(fetchCmsJobs())
  }, [dispatch])

  const sortedJobs = useMemo(
    () =>
      [...(jobs || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [jobs]
  )

  function startCreate() {
    setEditingId(null)
    setDraft({
      ...EMPTY_JOB,
      order: sortedJobs.length,
    })
    setMessage('')
    dispatch(clearJobsError())
  }

  function startEdit(job) {
    setEditingId(job._id)
    setDraft({
      title: job.title || '',
      slug: job.slug || '',
      department: job.department || '',
      location: job.location || '',
      employmentType: job.employmentType || 'full-time',
      text: job.text || job.description || '',
      description: job.description || job.text || '',
      logo: job.logo || '',
      experience: job.experience || '',
      vacancies: job.vacancies != null ? String(job.vacancies) : '',
      gender: GENDER_OPTIONS.includes(job.gender) ? job.gender : '',
      offset: Boolean(job.offset),
      isOpen: job.isOpen !== false,
      order: job.order ?? 0,
    })
    setMessage('')
    dispatch(clearJobsError())
  }

  function updateField(key, value) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'title' && !editingId) {
        next.slug = slugify(value)
      }
      if (key === 'text') {
        next.description = value
      }
      return next
    })
  }

  async function handleSave() {
    setMessage('')
    dispatch(clearJobsError())
    if (!draft.title.trim()) {
      setMessage('Title is required.')
      return
    }
    const slug = draft.slug.trim() || slugify(draft.title)
    if (!slug) {
      setMessage('Slug is required.')
      return
    }

    const payload = {
      ...draft,
      slug,
      text: draft.text,
      description: draft.description || draft.text,
      vacancies: String(draft.vacancies || ''),
      offset: Boolean(draft.offset),
      isOpen: draft.isOpen !== false,
      order: Number(draft.order) || 0,
    }

    const result = editingId
      ? await dispatch(updateCmsJob({ id: editingId, data: payload }))
      : await dispatch(createCmsJob(payload))

    if (
      createCmsJob.fulfilled.match(result) ||
      updateCmsJob.fulfilled.match(result)
    ) {
      setMessage(editingId ? 'Job updated.' : 'Job created.')
      if (!editingId) startCreate()
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this job? It will leave the public Careers grid.')) {
      return
    }
    setMessage('')
    dispatch(clearJobsError())
    const result = await dispatch(deleteCmsJob(id))
    if (deleteCmsJob.fulfilled.match(result)) {
      setMessage('Job deleted.')
      if (editingId === id) startCreate()
    }
  }

  return (
    <div className="cms-home">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">Open Roles</h2>
            <p className="cms-home__intro">
              Add and edit job cards for the public Careers page. Clip-path
              styles rotate automatically by card position— no need to pick a
              shape.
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
        {(message || error) && (
          <p className={`cms-home__status${error ? ' is-error' : ''}`}>
            {error || message}
          </p>
        )}
      </div>

      <div className="cms-home__list">
        {loadStatus === 'loading' && !sortedJobs.length ? (
          <p className="cms-home__status">Loading jobs…</p>
        ) : null}

        {sortedJobs.map((job, index) => (
          <div key={job._id} className="cms-home__card">
            <div className="cms-home__card-head">
              <h3 className="cms-home__card-title">
                {job.title}{' '}
                <span style={{ fontWeight: 500, opacity: 0.7 }}>
                  · order {job.order ?? index}
                  {job.isOpen === false ? ' · closed' : ''}
                  {job.offset ? ' · offset' : ''}
                </span>
              </h3>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="cms-home__ghost-btn"
                  onClick={() => startEdit(job)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="cms-home__danger-btn"
                  onClick={() => handleDelete(job._id)}
                >
                  Delete
                </button>
              </div>
            </div>
            <p className="cms-panel__text" style={{ margin: 0 }}>
              {job.text || job.description}
            </p>
          </div>
        ))}

        {!sortedJobs.length && loadStatus === 'succeeded' ? (
          <p className="cms-home__status">No jobs yet. Add one below.</p>
        ) : null}
      </div>

      <article className="cms-home__tabpanel cms-panel" style={{ marginTop: '1.25rem' }}>
        <div className="cms-home__tabpanel-head">
          <h3 className="cms-home__tabpanel-title">
            {editingId ? 'Edit job' : 'New job'}
          </h3>
          <span className="cms-home__section-meta">
            Public clip style follows list order
          </span>
        </div>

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
          <Field label="Card text" full>
            <TextArea
              value={draft.text}
              onChange={(v) => updateField('text', v)}
            />
          </Field>
          <JobLogoPicker
            value={draft.logo}
            onChange={(src) => updateField('logo', src)}
          />
        </div>

        <div
          className="cms-home__grid"
          style={{ marginTop: '0.85rem', alignItems: 'center' }}
        >
          <label className="cms-home__section-meta" style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={draft.isOpen !== false}
              onChange={(e) => updateField('isOpen', e.target.checked)}
            />
            Open on public site
          </label>
          <label className="cms-home__section-meta" style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={Boolean(draft.offset)}
              onChange={(e) => updateField('offset', e.target.checked)}
            />
            Offset card (stagger in 3-column grid)
          </label>
        </div>

        <div className="cms-home__actions" style={{ marginTop: '1rem' }}>
          <button
            type="button"
            className="cms-shell__btn cms-shell__btn--primary"
            onClick={handleSave}
            disabled={saveStatus === 'loading'}
          >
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
      </article>
    </div>
  )
}
