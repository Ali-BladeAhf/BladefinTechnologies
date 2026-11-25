'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import {
  JOB_ICON_GROUPS,
  JOB_ICON_OPTIONS,
  findJobIconBySrc,
} from '../../config/jobIcons'
import JobLogoMark from './JobLogoMark'

export default function JobLogoPicker({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const [dropUp, setDropUp] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const searchRef = useRef(null)
  const listId = useId()
  const selected = findJobIconBySrc(value)
  const filled = Boolean(value)

  function measurePlacement() {
    const node = rootRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    // Prefer opening upward near the bottom of the job modal
    setDropUp(spaceBelow < 280 && spaceAbove > spaceBelow)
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
    if (!q) return JOB_ICON_GROUPS

    return JOB_ICON_GROUPS.map((group) => ({
      ...group,
      icons: group.icons.filter(
        (icon) =>
          icon.label.toLowerCase().includes(q) ||
          icon.id.toLowerCase().includes(q) ||
          (icon.icon || '').toLowerCase().includes(q),
      ),
    })).filter((group) => group.icons.length > 0)
  }, [query])

  const totalMatches = filteredGroups.reduce(
    (sum, group) => sum + group.icons.length,
    0,
  )

  function pick(option) {
    onChange(option.src)
    setOpen(false)
    setQuery('')
  }

  function clearSelection(event) {
    event.stopPropagation()
    onChange('')
    setOpen(false)
  }

  return (
    <div className="cms-job-logo-picker">
      <div className="cms-job-logo-picker__head">
        <h4 className="cms-home__tabpanel-title">Card icon</h4>
        <p className="cms-home__section-meta">
          Search Iconify logos (same set as Home → Our Expertise) and assign
          one to this open role card.
        </p>
      </div>

      <div
        ref={rootRef}
        className={`cms-home__field cms-home__field--select cms-job-logo-picker__field${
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
              <span className="cms-job-logo-picker__trigger-icon" aria-hidden="true">
                <JobLogoMark
                  src={value}
                  option={selected || undefined}
                  size={22}
                  imgClassName="cms-job-logo-picker__img"
                />
              </span>
            ) : null}
            <span
              className={`cms-home__select-value${filled ? '' : ' is-placeholder'}`}
            >
              {selected?.label ||
                (value ? 'Custom logo URL' : 'Search & select an icon')}
            </span>
          </span>
          <AppIcon
            icon="lucide:chevron-down"
            className="cms-home__select-chevron"
            size={16}
            strokeWidth={2.2}
          />
        </button>
        <span className="cms-home__label">Card icon</span>

        {open ? (
          <div
            id={listId}
            className={`cms-job-logo-picker__mega${dropUp ? ' is-dropup' : ''}`}
            role="listbox"
            aria-label="Card icons"
          >
            <div className="cms-job-logo-picker__mega-head">
              <label className="cms-job-logo-picker__search">
                <AppIcon icon="lucide:search" size={15} aria-hidden />
                <input
                  ref={searchRef}
                  type="search"
                  className="cms-job-logo-picker__search-input"
                  placeholder="Search icons (React, Azure, Copilot…)"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search icons"
                />
              </label>
              {filled ? (
                <button
                  type="button"
                  className="cms-job-logo-picker__clear"
                  onClick={clearSelection}
                >
                  Clear
                </button>
              ) : null}
            </div>

            <div className="cms-job-logo-picker__mega-body">
              {filteredGroups.length === 0 ? (
                <p className="cms-job-logo-picker__empty">
                  No icons match “{query.trim()}”. Try another name from the{' '}
                  {JOB_ICON_OPTIONS.length} available logos.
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
                        const isSelected =
                          value === option.src || selected?.id === option.id
                        return (
                          <button
                            key={option.id}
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
                              <JobLogoMark
                                option={option}
                                size={28}
                                imgClassName="cms-job-logo-picker__img"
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
                : `${JOB_ICON_OPTIONS.length} icons · Iconify SVGs`}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
