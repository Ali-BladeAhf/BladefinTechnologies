'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import {
  SERVICE_ICON_GROUPS,
  SERVICE_ICON_OPTIONS,
  isServiceIconDefault,
  resolveServiceIcon,
} from '../../../lib/serviceIcons'

function findServiceIconOption(iconId) {
  if (!iconId) return null
  return SERVICE_ICON_OPTIONS.find((item) => item.icon === iconId) || null
}

/**
 * Service icon editor — same Lucide picker pattern as CMS FAQ icons.
 */
export default function ServiceIconField({ slug, value, onChange }) {
  const listId = useId()
  const rootRef = useRef(null)
  const searchRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [dropUp, setDropUp] = useState(false)
  const [query, setQuery] = useState('')

  const stored = value || ''
  const resolved = useMemo(
    () => resolveServiceIcon(slug, stored),
    [slug, stored],
  )
  const selected = findServiceIconOption(resolved)
  const usingDefault = isServiceIconDefault(slug, stored)
  const filled = Boolean(resolved)

  function measurePlacement() {
    const node = rootRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    setDropUp(spaceBelow < 320 && spaceAbove > spaceBelow)
  }

  useEffect(() => {
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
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
    if (!open) {
      setQuery('')
      return undefined
    }
    measurePlacement()
    const timer = window.setTimeout(() => searchRef.current?.focus(), 20)
    window.addEventListener('resize', measurePlacement)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', measurePlacement)
    }
  }, [open])

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SERVICE_ICON_GROUPS
    return SERVICE_ICON_GROUPS.map((group) => ({
      ...group,
      icons: group.icons.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.icon.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q),
      ),
    })).filter((group) => group.icons.length > 0)
  }, [query])

  const totalMatches = filteredGroups.reduce(
    (sum, group) => sum + group.icons.length,
    0,
  )

  function pick(option) {
    onChange(option.icon)
    setOpen(false)
    setQuery('')
  }

  function clearToDefault(event) {
    event.stopPropagation()
    onChange('')
    setOpen(false)
    setQuery('')
  }

  return (
    <div
      ref={rootRef}
      className={`cms-home__field cms-home__field--select cms-job-logo-picker__field cms-faq-icon-field${
        filled ? ' is-filled' : ''
      }${open ? ' is-open' : ''}${dropUp && open ? ' is-dropup' : ''}`}
    >
      <button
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
          {filled ? (
            <span
              className="cms-job-logo-picker__trigger-icon"
              aria-hidden="true"
            >
              <AppIcon
                icon={resolved}
                size={14}
                strokeWidth={1.25}
                className="cms-faq-light-icon"
              />
            </span>
          ) : null}
          <span
            className={`cms-home__select-value${filled ? '' : ' is-placeholder'}`}
          >
            {selected?.label ||
              (resolved ? resolved.replace(/^lucide:/, '') : 'Search & select an icon')}
          </span>
        </span>
        <AppIcon
          icon="lucide:chevron-down"
          className="cms-home__select-chevron"
          size={16}
          strokeWidth={1.6}
        />
      </button>
      <span className="cms-home__label">Service icon</span>

      {open ? (
        <div
          id={listId}
          className={`cms-job-logo-picker__mega${dropUp ? ' is-dropup' : ''}`}
          role="listbox"
          aria-label="Service icons"
        >
          <div className="cms-job-logo-picker__mega-head">
            <label className="cms-job-logo-picker__search">
              <AppIcon icon="mdi:magnify" size={15} aria-hidden />
              <input
                ref={searchRef}
                type="search"
                className="cms-job-logo-picker__search-input"
                placeholder="Search icons (calculator, cloud, sparkles…)"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search icons"
              />
            </label>
            {!usingDefault ? (
              <button
                type="button"
                className="cms-job-logo-picker__clear"
                onClick={clearToDefault}
              >
                Default
              </button>
            ) : null}
          </div>

          <div className="cms-job-logo-picker__mega-body">
            {filteredGroups.length === 0 ? (
              <p className="cms-job-logo-picker__empty">
                No icons match “{query.trim()}”. Try another name from the{' '}
                {SERVICE_ICON_OPTIONS.length} available icons.
              </p>
            ) : (
              filteredGroups.map((group) => (
                <div key={group.id} className="cms-job-logo-picker__group">
                  <p className="cms-job-logo-picker__group-label">
                    {group.label}
                  </p>
                  <div
                    className="cms-job-logo-picker__grid"
                    role="group"
                    aria-label={group.label}
                  >
                    {group.icons.map((option) => {
                      const isSelected = resolved === option.icon
                      return (
                        <button
                          key={option.icon}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          title={option.label}
                          className={`cms-job-logo-picker__item${
                            isSelected ? ' is-selected' : ''
                          }`}
                          onClick={() => pick(option)}
                        >
                          <span
                            className="cms-job-logo-picker__icon"
                            aria-hidden="true"
                          >
                            <AppIcon
                              icon={option.icon}
                              size={26}
                              strokeWidth={1.25}
                              className="cms-faq-light-icon"
                            />
                          </span>
                          <span className="cms-job-logo-picker__label">
                            {option.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <p className="cms-job-logo-picker__mega-foot">
            {query.trim()
              ? `${totalMatches} match${totalMatches === 1 ? '' : 'es'}`
              : `${SERVICE_ICON_OPTIONS.length} icons`}
          </p>
        </div>
      ) : null}
    </div>
  )
}
