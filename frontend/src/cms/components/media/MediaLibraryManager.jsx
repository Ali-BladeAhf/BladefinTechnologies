'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import DialogCloseButton from '../../../components/DialogCloseButton'
import CmsPagination from '../CmsPagination'
import FormSelect from '../FormSelect'
import '../../../styles/DialogCloseButton.css'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  clearCmsMediaError,
  deleteCmsMediaItem,
  fetchCmsMedia,
  selectCmsMedia,
  selectCmsMediaError,
  selectCmsMediaLimit,
  selectCmsMediaPage,
  selectCmsMediaSaveStatus,
  selectCmsMediaStats,
  selectCmsMediaStatus,
  selectCmsMediaTotal,
  selectCmsMediaTotalPages,
  updateCmsMediaItem,
  uploadCmsMediaItem,
} from '../../../store/slices/cms/cmsMediaSlice'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import CmsBtnSpinner from '../CmsBtnSpinner'
import CmsConfirmDialog from '../CmsConfirmDialog'
import CmsEmptyState from '../CmsEmptyState'
import { CmsContentAreaLoader } from '../CmsLoader'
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

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10 / page' },
  { value: '20', label: '20 / page' },
  { value: '50', label: '50 / page' },
  { value: '100', label: '100 / page' },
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
  const toast = useToast()
  const items = useAppSelector(selectCmsMedia)
  const loadStatus = useAppSelector(selectCmsMediaStatus)
  const saveStatus = useAppSelector(selectCmsMediaSaveStatus)
  const error = useAppSelector(selectCmsMediaError)
  const remotePage = useAppSelector(selectCmsMediaPage)
  const remoteLimit = useAppSelector(selectCmsMediaLimit)
  const total = useAppSelector(selectCmsMediaTotal)
  const totalPages = useAppSelector(selectCmsMediaTotalPages)
  const stats = useAppSelector(selectCmsMediaStats)
  const pagination = { page: remotePage, limit: remoteLimit, total, totalPages }

  const fileInputRef = useRef(null)
  const replaceInputRef = useRef(null)
  const [view, setView] = useState('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [folder, setFolder] = useState('all')
  const [uploadFolder, setUploadFolder] = useState('general')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [message, setMessage] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [altDraft, setAltDraft] = useState('')
  const [dropActive, setDropActive] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)

  const hasList =
    items.length > 0 || loadStatus === 'succeeded' || loadStatus === 'failed'
  const { contentLoading } = useCmsContentLoader({
    hasData: hasList,
    loadStatus,
  })

  useEffect(() => {
    const delay = searchQuery.trim() ? 280 : 0
    const timer = window.setTimeout(() => {
      dispatch(fetchCmsMedia({ q: searchQuery, folder, page, limit }))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [dispatch, searchQuery, folder, page, limit])

  const selected = useMemo(
    () => items.find((item) => String(item._id) === String(selectedId)) || null,
    [items, selectedId],
  )

  useEffect(() => {
    setAltDraft(selected?.alt || '')
  }, [selected])

  useEffect(() => {
    if (!selectedId) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedId(null)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [selectedId])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || folder !== 'all'

  const rangeStart =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const rangeEnd = Math.min(
    pagination.total,
    pagination.page * pagination.limit,
  )

  function clearFilters() {
    setSearchQuery('')
    setFolder('all')
    setPage(1)
  }

  function sourceLabel(item) {
    if (!item?.referenced) return 'Upload'
    return item.source === 'site' ? 'Public site' : 'On page'
  }

  function sourceBadgeClass(item) {
    if (!item?.referenced) return 'cms-media__badge cms-media__badge--upload'
    return 'cms-media__badge cms-media__badge--site'
  }

  function openDetails(id) {
    setSelectedId(id)
  }

  function closeDetails() {
    setSelectedId(null)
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
        setPage(1)
        setSelectedId(result.payload?._id || null)
        toast.success(
          `“${file.name}” was uploaded successfully.`,
          'Upload complete',
        )
      } else {
        toast.error(
          result.payload ||
            'The file could not be uploaded. Please try again.',
        )
      }
    }
  }

  function requestDelete(item) {
    if (!item?._id || item.referenced) return
    setPendingDelete(item)
  }

  async function confirmDelete() {
    if (!pendingDelete?._id) return
    const item = pendingDelete
    setMessage('')
    dispatch(clearCmsMediaError())
    const result = await dispatch(deleteCmsMediaItem(item._id))
    if (deleteCmsMediaItem.fulfilled.match(result)) {
      setMessage('Asset removed from the library.')
      if (String(selectedId) === String(item._id)) setSelectedId(null)
      toast.success(
        'The media asset was removed from the library.',
        'Media deleted',
      )
    } else {
      toast.error(
        result.payload ||
          'The media asset could not be deleted. Please try again.',
      )
    }
    setPendingDelete(null)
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
      toast.success('Alt text was saved successfully.', 'Success')
    } else {
      toast.error(
        result.payload ||
          'Alt text could not be saved. Please try again.',
      )
    }
  }

  async function handleReplaceImage(fileList) {
    if (!selected?._id || selected.referenced) return
    const file = Array.from(fileList || [])[0]
    if (!file) return
    if (
      !ALLOWED_TYPES.includes(file.type) &&
      !/\.(jpe?g|png|gif|webp|svg)$/i.test(file.name)
    ) {
      setMessage(`Skipped “${file.name}”: unsupported file type.`)
      return
    }
    if (file.size > MAX_BYTES) {
      setMessage(`Skipped “${file.name}”: larger than 10 MB.`)
      return
    }
    setMessage('')
    dispatch(clearCmsMediaError())
    const result = await dispatch(
      updateCmsMediaItem({
        id: selected._id,
        file,
        data: { alt: altDraft, folder: selected.folder || 'general' },
      }),
    )
    if (updateCmsMediaItem.fulfilled.match(result)) {
      setMessage(`Replaced image with “${file.name}”.`)
      if (result.payload?._id) setSelectedId(result.payload._id)
    }
  }

  function copyUrl(url) {
    if (!url) return
    navigator.clipboard?.writeText(url).then(
      () => setMessage('URL copied to clipboard.'),
      () => setMessage('The URL could not be copied. Please try again.'),
    )
  }

  function goToPage(nextPage) {
    const clamped = Math.min(
      Math.max(1, nextPage),
      Math.max(1, pagination.totalPages || 1),
    )
    setPage(clamped)
  }

  const paginationControls =
    pagination.total > 0 ? (
      <CmsPagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={limit}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        pageSizeOptions={PAGE_SIZE_OPTIONS.map((o) => Number(o.value))}
        itemLabel="assets"
        disabled={contentLoading || loadStatus === 'loading'}
        onPageChange={goToPage}
        onLimitChange={(next) => {
          setLimit(next)
          setPage(1)
        }}
      />
    ) : null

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
              disabled={contentLoading || saveStatus === 'loading'}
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
        {error && !contentLoading ? (
          <p className="cms-home__status is-error">
            {error}
          </p>
        ) : null}
      </div>

      {stats.total || loadStatus === 'succeeded' ? (
        <div className="cms-media__stats" aria-label="Library summary">
          <span className="cms-media__stat">
            <AppIcon icon="lucide:images" size={14} strokeWidth={1.75} />
            Total <span className="cms-media__stat-value">{stats.total}</span>
          </span>
          <span className="cms-media__stat">
            <AppIcon icon="lucide:upload" size={14} strokeWidth={1.75} />
            Uploads <span className="cms-media__stat-value">{stats.uploads}</span>
          </span>
          <span className="cms-media__stat">
            <AppIcon icon="lucide:globe" size={14} strokeWidth={1.75} />
            Site assets{' '}
            <span className="cms-media__stat-value">{stats.siteAssets}</span>
          </span>
        </div>
      ) : null}

      <div className="cms-media__toolbar">
        <div className="cms-media__filters" role="search">
          <label
            className={`cms-home__field cms-media__search-field${
              searchQuery ? ' is-filled' : ''
            }`}
          >
            <input
              className="cms-home__input"
              type="text"
              value={searchQuery}
              placeholder=" "
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              aria-label="Search media"
              autoComplete="off"
            />
            <span className="cms-home__label">Search media</span>
          </label>

          <FormSelect
            label="Folder"
            value={folder}
            onChange={(value) => {
              setFolder(value)
              setPage(1)
            }}
            options={FOLDER_OPTIONS}
            getOptionLabel={(option) => option.label}
            getOptionValue={(option) => option.value}
            fieldClassName="cms-media__folder-field"
          />
        </div>

        <div className="cms-media__view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            className={`cms-media__view-btn${view === 'grid' ? ' is-active' : ''}`}
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
            disabled={contentLoading}
          >
            <AppIcon icon="lucide:layout-grid" size={15} strokeWidth={1.5} />
            Grid
          </button>
          <button
            type="button"
            className={`cms-media__view-btn${view === 'list' ? ' is-active' : ''}`}
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
            disabled={contentLoading}
          >
            <AppIcon icon="lucide:list" size={15} strokeWidth={1.5} />
            List
          </button>
        </div>
      </div>

      {!contentLoading && !selectedId ? (
        <div className="cms-media__hint" role="status">
          <p className="cms-media__hint-title">No asset selected</p>
          <p className="cms-media__hint-text">
            Click an image in the grid to open details. The grid includes
            public-site imagery and library uploads. Edit alt text only on
            uploads; page/site assets stay read-only here.
          </p>
        </div>
      ) : null}

      {contentLoading ? (
        <CmsContentAreaLoader label="Loading media library" />
      ) : (
      <div
        className={`cms-media__main${dropActive ? ' is-drop-active' : ''}`}
        onDragEnter={(e) => {
          e.preventDefault()
          setDropActive(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDropActive(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setDropActive(false)
          }
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDropActive(false)
          handleFiles(e.dataTransfer.files)
        }}
      >
        {!items.length && loadStatus === 'succeeded' ? (
          <>
            <CmsEmptyState
              icon={hasActiveFilters ? 'lucide:search' : 'lucide:image'}
              title={hasActiveFilters ? 'No matching assets' : 'No assets yet'}
              description={
                hasActiveFilters
                  ? 'Try clearing search or folder filters, or upload a new file.'
                  : 'Upload images to start building your media library.'
              }
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                marginTop: '-1.25rem',
                paddingBottom: '2rem',
              }}
            >
              {hasActiveFilters ? (
                <button
                  type="button"
                  className="cms-shell__btn cms-shell__btn--primary"
                  onClick={clearFilters}
                >
                  <span>Clear filters</span>
                  <span className="cms-shell__btn-icon" aria-hidden="true">
                    <AppIcon icon="lucide:filter-x" size={13} />
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="cms-shell__btn cms-shell__btn--primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span>Choose files</span>
                  <span className="cms-shell__btn-icon" aria-hidden="true">
                    <AppIcon icon="lucide:upload" size={13} />
                  </span>
                </button>
              )}
            </div>
          </>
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
                    onClick={() => openDetails(item._id)}
                  >
                    <span className="cms-media__card-thumb">
                      {isImage(item.mimeType) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={item.alt || item.originalName || ''} />
                      ) : (
                        <AppIcon icon="lucide:file" size={24} strokeWidth={1.5} />
                      )}
                      <span className="cms-media__card-badges">
                        <span className={sourceBadgeClass(item)}>
                          {sourceLabel(item)}
                        </span>
                      </span>
                    </span>
                    <span className="cms-media__card-meta">
                      <span className="cms-media__card-name">
                        {item.originalName || item.filename}
                      </span>
                      <span className="cms-media__card-sub">
                        <span>{item.folder || 'general'}</span>
                        <span className="cms-media__card-dot" aria-hidden="true" />
                        <span>
                          {item.referenced
                            ? sourceLabel(item)
                            : formatBytes(item.size)}
                        </span>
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
                      onClick={() => openDetails(item._id)}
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
                            className="cms-shell__btn cms-shell__btn--primary"
                            onClick={(e) => {
                              e.stopPropagation()
                              copyUrl(item.url)
                            }}
                          >
                            <span>Copy URL</span>
                            <span className="cms-shell__btn-icon" aria-hidden="true">
                              <AppIcon icon="lucide:copy" size={13} />
                            </span>
                          </button>
                          {!item.referenced ? (
                            <button
                              type="button"
                              className="cms-home__danger-btn"
                              onClick={(e) => {
                                e.stopPropagation()
                                requestDelete(item)
                              }}
                            >
                              <span>Delete</span>
                              <span className="cms-shell__btn-icon" aria-hidden="true">
                                <AppIcon icon="lucide:trash-2" size={13} />
                              </span>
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
      )}

      {paginationControls}

      {!contentLoading && selected ? (
        <div
          className="cms-media__modal"
          role="dialog"
          aria-modal="true"
          aria-label="Asset details"
        >
          <button
            type="button"
            className="cms-media__modal-backdrop"
            aria-label="Close details"
            onClick={closeDetails}
          />
          <div className="cms-media__modal-panel cms-media__modal-card">
            <DialogCloseButton
              className="cms-media__modal-close"
              onClick={closeDetails}
            />

            <div className="cms-media__modal-grid">
              <div className="cms-media__modal-col cms-media__modal-col--preview">
                <div className="cms-media__detail-preview">
                  <figure className="cms-media__shot">
                    <span className="cms-media__shot-border" aria-hidden="true" />
                    <div className="cms-media__shot-frame">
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
                  </figure>
                </div>
                {!selected.referenced ? (
                  <div className="cms-media__replace-row">
                    <button
                      type="button"
                      className="cms-shell__btn cms-shell__btn--primary cms-media__replace-btn"
                      onClick={() => replaceInputRef.current?.click()}
                      disabled={saveStatus === 'loading'}
                      aria-busy={saveStatus === 'loading'}
                    >
                      {saveStatus === 'loading' ? <CmsBtnSpinner /> : null}
                      <span>
                        {saveStatus === 'loading' ? 'Working…' : 'Replace image'}
                      </span>
                      <span className="cms-shell__btn-icon" aria-hidden="true">
                        <span className="cms-shell__btn-arrow">→</span>
                      </span>
                    </button>
                    <input
                      ref={replaceInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                      className="cms-media__file-input"
                      onChange={(e) => {
                        handleReplaceImage(e.target.files)
                        e.target.value = ''
                      }}
                    />
                  </div>
                ) : null}
              </div>

              <div className="cms-media__modal-col cms-media__modal-col--meta">
                <div className="cms-media__detail-badges">
                  <span className={sourceBadgeClass(selected)}>
                    {sourceLabel(selected)}
                  </span>
                  <span className="cms-media__badge">
                    {selected.folder || 'general'}
                  </span>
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
                    Library upload · replace the image, edit alt text, or delete.
                  </p>
                )}

                <div className="cms-media__detail-form">
                  <label className="cms-home__field is-filled">
                    <input
                      className="cms-home__input"
                      type="text"
                      value={selected.folder || 'general'}
                      placeholder=" "
                      readOnly
                    />
                    <span className="cms-home__label">Folder</span>
                  </label>
                  <label className="cms-home__field is-filled">
                    <input
                      className="cms-home__input"
                      type="text"
                      value={selected.mimeType || '—'}
                      placeholder=" "
                      readOnly
                    />
                    <span className="cms-home__label">Type</span>
                  </label>
                  <label className="cms-home__field is-filled">
                    <input
                      className="cms-home__input"
                      type="text"
                      value={
                        selected.referenced ? '—' : formatBytes(selected.size)
                      }
                      placeholder=" "
                      readOnly
                    />
                    <span className="cms-home__label">Size</span>
                  </label>
                  <label className="cms-home__field is-filled">
                    <input
                      className="cms-home__input"
                      type="text"
                      value={formatDate(selected.createdAt)}
                      placeholder=" "
                      readOnly
                    />
                    <span className="cms-home__label">Added</span>
                  </label>
                  <label className="cms-home__field cms-home__field--full is-filled">
                    <input
                      className="cms-home__input"
                      type="text"
                      value={selected.url || ''}
                      placeholder=" "
                      readOnly
                    />
                    <span className="cms-home__label">URL</span>
                  </label>
                  {selected.referenced ? (
                    <label className="cms-home__field cms-home__field--full is-filled">
                      <input
                        className="cms-home__input"
                        type="text"
                        value={
                          selected.alt?.trim()
                            ? selected.alt
                            : 'No alt stored on this page reference'
                        }
                        placeholder=" "
                        readOnly
                      />
                      <span className="cms-home__label">Alt text</span>
                    </label>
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
                </div>

                <div className="cms-media__detail-actions">
                  <button
                    type="button"
                    className="cms-shell__btn cms-shell__btn--primary"
                    onClick={() => copyUrl(selected.url)}
                  >
                    <span>Copy URL</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:copy" size={13} />
                    </span>
                  </button>
                  {!selected.referenced ? (
                    <>
                      <button
                        type="button"
                        className="cms-shell__btn cms-shell__btn--primary"
                        onClick={handleSaveAlt}
                        disabled={saveStatus === 'loading'}
                        aria-busy={saveStatus === 'loading'}
                      >
                        {saveStatus === 'loading' ? <CmsBtnSpinner /> : null}
                        <span>
                          {saveStatus === 'loading' ? 'Saving…' : 'Save alt'}
                        </span>
                        <span className="cms-shell__btn-icon" aria-hidden="true">
                          <span className="cms-shell__btn-arrow">→</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="cms-home__danger-btn"
                        onClick={() => requestDelete(selected)}
                      >
                        <span>Delete</span>
                        <span className="cms-shell__btn-icon" aria-hidden="true">
                          <AppIcon icon="lucide:trash-2" size={13} />
                        </span>
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete media asset"
        description={
          pendingDelete ? (
            <>
              This will permanently remove{' '}
              <strong>
                {pendingDelete.originalName || pendingDelete.filename}
              </strong>{' '}
              from the media library. This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Delete"
        busy={saveStatus === 'loading'}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
