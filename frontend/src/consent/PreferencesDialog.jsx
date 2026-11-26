'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import DialogCloseButton from '../components/DialogCloseButton'
import { useConsent } from './useConsent'
import { CATEGORIES } from './config'
import { getCookieRegistrySync } from './cookieRegistry'
import '../styles/PreferencesDialog.css'
import '../styles/DialogCloseButton.css'

/** All elements that can receive keyboard focus. */
const FOCUSABLE_SELECTORS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

/**
 * Accessible modal dialog for managing cookie category preferences.
 *
 * Accessibility:
 *  - role="dialog" + aria-modal="true"
 *  - Focus trapped inside while open; Esc closes
 *  - Focus returns to the element that triggered the dialog
 *  - Reduced-motion: transitions are disabled via @media
 */
export function PreferencesDialog() {
  const { consent, gpcActive, isPreferencesOpen, closePreferences, save } = useConsent()

  const dialogRef = useRef(null)
  const triggerRef = useRef(null)
  const [localPrefs, setLocalPrefs] = useState(() => ({ ...consent }))

  // Sync local prefs and capture trigger element when dialog opens.
  useEffect(() => {
    if (isPreferencesOpen) {
      setLocalPrefs({ ...consent })
      triggerRef.current = /** @type {HTMLElement|null} */ (document.activeElement)
      // Move focus into the dialog after paint.
      requestAnimationFrame(() => {
        const first = dialogRef.current?.querySelector(FOCUSABLE_SELECTORS)
        if (first) /** @type {HTMLElement} */ (first).focus()
      })
    } else {
      // Return focus to the element that opened the dialog.
      triggerRef.current?.focus()
      triggerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreferencesOpen])

  // Focus trap + Esc handler.
  useEffect(() => {
    if (!isPreferencesOpen) return

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        closePreferences()
        return
      }
      if (e.key !== 'Tab') return

      const dialog = dialogRef.current
      if (!dialog) return

      const focusable = /** @type {HTMLElement[]} */ (
        Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTORS))
      )
      if (!focusable.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isPreferencesOpen, closePreferences])

  const handleToggle = useCallback((categoryId) => {
    setLocalPrefs((prev) => ({ ...prev, [categoryId]: !prev[categoryId] }))
  }, [])

  const handleSave = useCallback(() => {
    save(localPrefs)
  }, [save, localPrefs])

  if (!isPreferencesOpen) return null

  const registry = getCookieRegistrySync()
  const visibleCategories = Object.values(CATEGORIES).filter((c) => !c.hidden)

  return (
    <>
      {/* Backdrop — clicking it closes the dialog */}
      <div
        className="pref-dialog__backdrop"
        onClick={closePreferences}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pref-dialog-title"
        className="pref-dialog"
      >
        {/* Header */}
        <div className="pref-dialog__header">
          <h2 id="pref-dialog-title" className="pref-dialog__title">
            Cookie preferences
          </h2>
          <DialogCloseButton
            className="pref-dialog__close"
            label="Close cookie preferences dialog"
            onClick={closePreferences}
          />
        </div>

        {/* Body */}
        <div className="pref-dialog__body">
          {gpcActive && (
            <div className="pref-dialog__gpc-notice" role="note">
              <strong>Your browser&rsquo;s Global Privacy Control signal is being honored.</strong>{' '}
              Analytics cookies have been set to off. You may override this below.
            </div>
          )}

          {visibleCategories.map((category) => {
            const cookies = registry.filter((c) => c.category === category.id)
            const isRequired = category.required
            const isChecked = isRequired ? true : (localPrefs[category.id] ?? false)

            return (
              <div key={category.id} className="pref-dialog__category">
                <div className="pref-dialog__category-row">
                  <div className="pref-dialog__category-info">
                    <h3 className="pref-dialog__category-name">{category.label}</h3>
                    <p className="pref-dialog__category-desc">{category.description}</p>
                  </div>

                  {isRequired ? (
                    <span className="pref-dialog__always-on" aria-label="Always active">
                      Always active
                    </span>
                  ) : (
                    <label
                      className="pref-dialog__toggle"
                      aria-label={`${category.label} cookies: ${isChecked ? 'on' : 'off'}`}
                    >
                      <input
                        type="checkbox"
                        className="pref-dialog__toggle-input"
                        checked={isChecked}
                        onChange={() => handleToggle(category.id)}
                      />
                      <span className="pref-dialog__toggle-track" aria-hidden="true" />
                    </label>
                  )}
                </div>

                {cookies.length > 0 && (
                  <ul className="pref-dialog__cookie-list">
                    {cookies.map((c) => (
                      <li key={c.id} className="pref-dialog__cookie-item">
                        <div className="pref-dialog__cookie-top">
                          <code className="pref-dialog__code">{c.name}</code>
                        </div>
                        <p className="pref-dialog__cookie-purpose">{c.purpose}</p>
                        <p className="pref-dialog__cookie-meta">
                          <span>{c.provider}</span>
                          <span aria-hidden="true">·</span>
                          <span>{c.duration}</span>
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="pref-dialog__footer">
          <button
            type="button"
            className="pref-dialog__save-btn"
            onClick={handleSave}
          >
            <span>Save preferences</span>
            <span className="pref-dialog__save-btn-icon" aria-hidden="true">
              <span className="pref-dialog__save-btn-arrow">→</span>
            </span>
          </button>
        </div>
      </div>
    </>
  )
}
