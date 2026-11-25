'use client'

import { useEffect, useId, useRef, useState } from 'react'
import AppIcon from '../../../components/AppIcon'

/**
 * Left-aligned section/question picker — replaces multi-column tab strips
 * on FAQ / Privacy / Terms / Cookies CMS pages.
 */
export default function SectionNavDropdown({
  heading,
  description,
  label = 'Question',
  options = [],
  value,
  onChange,
  ariaLabel,
}) {
  const listId = useId()
  const rootRef = useRef(null)
  const [open, setOpen] = useState(false)
  const selected =
    options.find((option) => option.value === value) || options[0] || null
  const filled = Boolean(selected)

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

  if (!options.length) return null

  return (
    <div className="cms-section-nav">
      {heading || description ? (
        <div className="cms-section-nav__head">
          {heading ? (
            <h3 className="cms-home__tabpanel-title">{heading}</h3>
          ) : null}
          {description ? (
            <p className="cms-home__intro cms-section-nav__desc">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div
        ref={rootRef}
        className={`cms-home__field cms-home__field--select cms-section-nav__field${
          filled ? ' is-filled' : ''
        }${open ? ' is-open' : ''}`}
      >
        <button
          type="button"
          className="cms-home__input cms-home__select-trigger cms-section-nav__trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={ariaLabel || label}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="cms-section-nav__trigger-main">
            <span
              className={`cms-home__select-value${
                filled ? '' : ' is-placeholder'
              }`}
            >
              {selected?.label || 'Select…'}
            </span>
          </span>
          <AppIcon
            icon="lucide:chevron-down"
            className="cms-home__select-chevron"
            size={16}
            strokeWidth={1.6}
          />
        </button>
        <span className="cms-home__label">{label}</span>

        {open ? (
          <ul
            id={listId}
            className="cms-home__select-menu cms-section-nav__menu"
            role="listbox"
            aria-label={ariaLabel || label}
          >
            {options.map((option) => {
              const isSelected = option.value === value
              return (
                <li key={option.value} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`cms-home__select-option cms-section-nav__option${
                      isSelected ? ' is-selected' : ''
                    }`}
                    onClick={() => {
                      onChange(option.value)
                      setOpen(false)
                    }}
                  >
                    <span className="cms-section-nav__option-label">
                      {option.label}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
