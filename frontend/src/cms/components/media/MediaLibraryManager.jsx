'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import FormSelect from '../FormSelect'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsMediaError,
  deleteCmsMediaItem,
  fetchCmsMedia,
  selectCmsMedia,
  selectCmsMediaError,
  selectCmsMediaSaveStatus,
  selectCmsMediaStatus,
  updateCmsMediaItem,
  uploadCmsMediaItem,
} from '../../../store/slices/cms/cmsMediaSlice'
import '../../styles/CmsHome.css'
import '../../styles/CmsMedia.css'

const FOLDER_OPTIONS = [
  { value: 'all', label: 'All folders' },
  { value: 'general', label: 'General' },
  { value: 'home', label: 'Home' },
  { value: 'about', label: 'About' },
  { value: 'industries', label: 'Industries' },
  { value: 'work', label: 'Work' },
  { value: 'careers', label: 'Careers' },
  { value: 'contact', label: 'Contact' },
  { value: 'services', label: 'Services' },
  { value: 'legal', label: 'Legal' },
]

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]
const MAX_BYTES = 10 * 1024 * 1024

function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return '—'
  }
}

function isImage(mimeType) {
  return String(mimeType || '').startsWith('image/')
}

export default function MediaLibraryManager() {
  const dispatch = useAppDispatch()
  const items = useAppSelector(selectCmsMedia)
  const loadStatus = useAppSelector(selectCmsMediaStatus)
  const saveStatus = useAppSelector(selectCmsMediaSaveStatus)
  const error = useAppSelector(selectCmsMediaError)

  const fileInputRef = useRef(null)
  const [view, setView] = useState('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [folder, setFolder] = useState('all')
  const [uploadFolder, setUploadFolder] = useState('general')
  const [message, setMessage] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [altDraft, setAltDraft] = useState('')

  useEffect(() => {
    dispatch(fetchCmsMedia({ q: '', folder: 'all' }))
  }, [dispatch])

  useEffect(() => {
    const delay = searchQuery.trim() ? 280 : 0
    const timer = window.setTimeout(() => {
      dispatch(fetchCmsMedia({ q: searchQuery, folder }))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [dispatch, searchQuery, folder])

  const selected = useMemo(
    () => items.find((item) => String(item._id) === String(selectedId)) || null,
    [items, selectedId],
  )

  useEffect(() => {
    setAltDraft(selected?.alt || '')
  }, [selected])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || folder !== 'all'

  function clearFilters() {
    setSearchQuery('')
    setFolder('all')
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setMessage('')
    dispatch(clearCmsMediaError())

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type) && !/\.(jpe?g|png|gif|webp|svg)$/i.test(file.name)) {
        setMessage(`Skipped “${file.name}”: unsupported file type.`)
        continue
      }
      if (file.size > MAX_BYTES) {
        setMessage(`Skipped “${file.name}”: larger than 10 MB.`)
        continue
      }
      const result = await dispatch(
        uploadCmsMediaItem({ file, folder: uploadFolder }),
      )
      if (uploadCmsMediaItem.fulfilled.match(result)) {
        setMessage(`Uploaded “${file.name}”.`)
        setSelectedId(result.payload?._id || null)
      }
    }
  }

  async function handleDelete(item) {
    if (!item?._id || item.referenced) return
    const ok = window.confirm(
      `Remove “${item.originalName || item.filename}” from the library? This cannot be undone.`,
    )
    if (!ok) return
    setMessage('')
    dispatch(clearCmsMediaError())
    const result = await dispatch(deleteCmsMediaItem(item._id))
    if (deleteCmsMediaItem.fulfilled.match(result)) {
      setMessage('Asset removed from the library.')
      if (String(selectedId) === String(item._id)) setSelectedId(null)
    }
  }

  async function handleSaveAlt() {
    if (!selected?._id || selected.referenced) return
    setMessage('')
    dispatch(clearCmsMediaError())
    const result = await dispatch(
      updateCmsMediaItem({ id: selected._id, data: { alt: altDraft } }),
    )
    if (updateCmsMediaItem.fulfilled.match(result)) {
      setMessage('Alt text saved.')
    }
  }

  function copyUrl(url) {
    if (!url) return
    navigator.clipboard?.writeText(url).then(
      () => setMessage('URL copied to clipboard.'),
      () => setMessage('Could not copy URL.'),
    )
  }

  return (
    <div className="cms-home cms-media">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">Media Library</h2>
            <p className="cms-home__intro">
              Browse images used on the public site, plus library uploads.
              Organize by folder, copy URLs into page editors, and edit alt text
              on uploaded assets.
            </p>
          </div>
          <div className="cms-home__actions cms-media__header-actions">
            <FormSelect
              label="Upload to"
              value={uploadFolder}
              onChange={setUploadFolder}
              options={FOLDER_OPTIONS.filter((o) => o.value !== 'all')}
              getOptionLabel={(option) => option.label}
              getOptionValue={(option) => option.value}
              fieldClassName="cms-media__upload-select"
            />
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={() => fileInputRef.current?.click()}
              disabled={saveStatus === 'loading'}
            >
              <span>{saveStatus === 'loading' ? 'Working…' : 'Upload'}</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
              multiple
              className="cms-media__file-input"
              onChange={(e) => {
                handleFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>
        </div>
        {(message || error) && (
          <p className={`cms-home__status${error ? ' is-error' : ''}`}>
            {error || message}
          </p>
        )}
      </div>

      <div className="cms-media__toolbar">
        <div className="cms-media__filters" role="search">
          <div className="cms-media__search-field">
            <span className="cms-media__search-icon" aria-hidden="true">
              <AppIcon icon="mdi:magnify" size={16} />
            </span>
            <label
              className={`cms-home__field${
                searchQuery ? ' is-filled' : ''
              }`}
            >
              <input
                className="cms-home__input"
                type="search"
                value={searchQuery}
                placeholder=" "
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search media"
              />
              <span className="cms-home__label">Search media</span>
            </label>
          </div>

          <FormSelect
            label="Folder"
            value={folder}
            onChange={setFolder}
            options={FOLDER_OPTIONS}
            getOptionLabel={(option) => option.label}
            getOptionValue={(option) => option.value}
            fieldClassName="cms-media__folder-field"
          />

          <button
            type="button"
            className="cms-home__ghost-btn cms-media__filters-clear"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
          >
            Clear
          </button>
        </div>

        <div className="cms-media__view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            className={`cms-media__view-btn${view === 'grid' ? ' is-active' : ''}`}
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
          >
            <AppIcon icon="lucide:layout-grid" size={15} strokeWidth={1.5} />
            Grid
          </button>
          <button
            type="button"
            className={`cms-media__view-btn${view === 'list' ? ' is-active' : ''}`}
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            <AppIcon icon="lucide:list" size={15} strokeWidth={1.5} />
            List
          </button>
        </div>
      </div>

      <div className="cms-media__layout">
        <div className="cms-media__main">
          {loadStatus === 'loading' && !items.length ? (
            <p className="cms-home__status">Loading media…</p>
          ) : null}

          {!items.length && loadStatus === 'succeeded' ? (
            <div
              className="cms-media__empty"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                handleFiles(e.dataTransfer.files)
              }}
            >
              <AppIcon icon="lucide:image" size={28} strokeWidth={1.5} />
              <p className="cms-media__empty-title">
                {hasActiveFilters ? 'No matching assets' : 'No assets yet'}
              </p>
              <p className="cms-media__empty-text">
                {hasActiveFilters
                  ? 'Try clearing search or folder filters, or upload a new file.'
                  : 'Upload images to start building your library, or drop files here.'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  className="cms-home__ghost-btn"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="cms-home__ghost-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose files
                </button>
              )}
            </div>
          ) : null}

          {items.length && view === 'grid' ? (
            <ul className="cms-media__grid" aria-label="Media grid">
              {items.map((item, index) => {
                const active = String(item._id) === String(selectedId)
                const src = resolveMediaUrl(item.url)
                const itemKey = `${item._id || 'media'}-${item.url || index}`
                return (
                  <li key={itemKey}>
                    <button
                      type="button"
                      className={`cms-media__card${active ? ' is-selected' : ''}`}
                      onClick={() => setSelectedId(item._id)}
                    >
                      <span className="cms-media__card-thumb">
                        {isImage(item.mimeType) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt={item.alt || item.originalName || ''} />
                        ) : (
                          <AppIcon icon="lucide:file" size={24} strokeWidth={1.5} />
                        )}
                      </span>
                      <span className="cms-media__card-meta">
                        <span className="cms-media__card-name">
                          {item.originalName || item.filename}
                        </span>
                        <span className="cms-media__card-sub">
                          {item.folder || 'general'}
                          {item.referenced
                            ? item.source === 'site'
                              ? ' · Public site'
                              : ' · On page'
                            : ` · ${formatBytes(item.size)}`}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {items.length && view === 'list' ? (
            <div className="cms-media__table-wrap">
              <table className="cms-media__table">
                <thead>
                  <tr>
                    <th scope="col">Preview</th>
                    <th scope="col">Name</th>
                    <th scope="col">Folder</th>
                    <th scope="col">Size</th>
                    <th scope="col">Added</th>
                    <th scope="col">
                      <span className="cms-media__sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                    const active = String(item._id) === String(selectedId)
                    const src = resolveMediaUrl(item.url)
                    const itemKey = `${item._id || 'media'}-${item.url || index}`
                    return (
                      <tr
                        key={itemKey}
                        className={active ? 'is-selected' : ''}
                        onClick={() => setSelectedId(item._id)}
                      >
                        <td>
                          <span className="cms-media__list-thumb">
                            {isImage(item.mimeType) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={src}
                                alt={item.alt || item.originalName || ''}
                              />
                            ) : (
                              <AppIcon
                                icon="lucide:file"
                                size={18}
                                strokeWidth={1.5}
                              />
                            )}
                          </span>
                        </td>
                        <td>
                          <span className="cms-media__list-name">
                            {item.originalName || item.filename}
                          </span>
                        </td>
                        <td>{item.folder || 'general'}</td>
                        <td>{formatBytes(item.size)}</td>
                        <td>{formatDate(item.createdAt)}</td>
                        <td>
                          <div className="cms-media__row-actions">
                            <button
                              type="button"
                              className="cms-home__ghost-btn"
                              onClick={(e) => {
                                e.stopPropagation()
                                copyUrl(item.url)
                              }}
                            >
                              Copy URL
                            </button>
                            {!item.referenced ? (
                              <button
                                type="button"
                                className="cms-home__danger-btn"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDelete(item)
                                }}
                              >
                                Delete
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        <aside className="cms-media__detail cms-panel" aria-label="Asset details">
          {selected ? (
            <>
              <div className="cms-media__detail-preview">
                {isImage(selected.mimeType) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveMediaUrl(selected.url)}
                    alt={selected.alt || selected.originalName || ''}
                  />
                ) : (
                  <AppIcon icon="lucide:file" size={36} strokeWidth={1.5} />
                )}
              </div>
              <h3 className="cms-home__tabpanel-title">
                {selected.originalName || selected.filename}
              </h3>
              {selected.referenced ? (
                <p className="cms-home__section-meta">
                  {selected.source === 'site'
                    ? 'Public site asset · read-only here. Copy the URL for use in editors.'
                    : "Used on a site page · read-only here. Edit alt text in that page's content editor (image field)."}
                </p>
              ) : (
                <p className="cms-home__section-meta">
                  Library upload · edit alt text below, then save.
                </p>
              )}
              <dl className="cms-media__detail-list">
                <div>
                  <dt>Folder</dt>
                  <dd>{selected.folder || 'general'}</dd>
                </div>
                <div>
                  <dt>Type</dt>
                  <dd>{selected.mimeType || '—'}</dd>
                </div>
                <div>
                  <dt>Size</dt>
                  <dd>
                    {selected.referenced ? '—' : formatBytes(selected.size)}
                  </dd>
                </div>
                <div>
                  <dt>Added</dt>
                  <dd>{formatDate(selected.createdAt)}</dd>
                </div>
                <div>
                  <dt>URL</dt>
                  <dd className="cms-media__detail-url">{selected.url}</dd>
                </div>
              </dl>

              {selected.referenced ? (
                <div className="cms-media__alt-readonly">
                  <span className="cms-media__alt-readonly-label">Alt text</span>
                  <p className="cms-media__alt-readonly-value">
                    {selected.alt?.trim()
                      ? selected.alt
                      : 'No alt stored on this page reference. Open the page editor to set it.'}
                  </p>
                </div>
              ) : (
                <label
                  className={`cms-home__field cms-home__field--full${
                    altDraft ? ' is-filled' : ''
                  }`}
                >
                  <input
                    className="cms-home__input"
                    value={altDraft}
                    placeholder=" "
                    onChange={(e) => setAltDraft(e.target.value)}
                  />
                  <span className="cms-home__label">Alt text</span>
                </label>
              )}

              <div className="cms-media__detail-actions">
                <button
                  type="button"
                  className="cms-home__ghost-btn"
                  onClick={() => copyUrl(selected.url)}
                >
                  Copy URL
                </button>
                {!selected.referenced ? (
                  <>
                    <button
                      type="button"
                      className="cms-shell__btn cms-shell__btn--primary"
                      onClick={handleSaveAlt}
                      disabled={saveStatus === 'loading'}
                    >
                      <span>Save alt</span>
                    </button>
                    <button
                      type="button"
                      className="cms-home__danger-btn"
                      onClick={() => handleDelete(selected)}
                    >
                      Delete
                    </button>
                  </>
                ) : null}
              </div>
            </>
          ) : (
            <div className="cms-media__detail-empty">
              <AppIcon icon="lucide:mouse-pointer-click" size={22} strokeWidth={1.5} />
              <p className="cms-media__detail-empty-title">No asset selected</p>
              <p className="cms-media__detail-empty-text">
                Click an image in the grid to open details. The grid includes
                public-site imagery and library uploads. Edit alt text only on{' '}
                <strong>uploads</strong>; page/site assets stay read-only here.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
