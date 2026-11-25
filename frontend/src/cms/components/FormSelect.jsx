'use client'

import { useEffect, useId, useRef, useState } from 'react'
import AppIcon from '../../components/AppIcon'

/**
 * Shared CMS floating-label select — same chrome as Open Roles / Clip style.
 */
export default function FormSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select…',
  getOptionLabel = (option) => String(option),
  getOptionValue = (option) => option,
  fieldClassName = '',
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
          strokeWidth={1.6}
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
