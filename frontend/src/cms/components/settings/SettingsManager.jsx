'use client'

import { useEffect, useMemo, useState } from 'react'
import AppIcon from '../../../components/AppIcon'
import CmsImageField from '../CmsImageField'
import FormSelect from '../FormSelect'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  SETTINGS_FIELDS,
  SOCIAL_PLATFORM_OPTIONS,
  clearCmsSettingsError,
  createEmptySocialItem,
  fetchCmsSettings,
  normalizeSettingValue,
  saveCmsSettings,
  selectCmsSettings,
  selectCmsSettingsError,
  selectCmsSettingsSaveStatus,
  selectCmsSettingsStatus,
  valueFromItems,
} from '../../../store/slices/cms/cmsSettingsSlice'
import { fetchSiteSettings } from '../../../store/slices/siteSettingsSlice'
import { useToast } from '../../../components/toast/ToastProvider'
import { useCmsContentLoader } from '../../hooks/useCmsContentLoader'
import { CmsContentAreaLoader } from '../CmsLoader'
import CmsConfirmDialog from '../CmsConfirmDialog'
import '../../styles/CmsHome.css'
import '../../styles/CmsSettings.css'

function listsEqual(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
}

export default function SettingsManager() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const items = useAppSelector(selectCmsSettings)
  const loadStatus = useAppSelector(selectCmsSettingsStatus)
  const saveStatus = useAppSelector(selectCmsSettingsSaveStatus)
  const error = useAppSelector(selectCmsSettingsError)

  const [draft, setDraft] = useState({})
  const [message, setMessage] = useState('')
  const [pendingRemove, setPendingRemove] = useState(null)
  const hasData = Object.keys(draft).length > 0
  const hasList =
    hasData || loadStatus === 'succeeded' || loadStatus === 'failed'
  const { contentLoading } = useCmsContentLoader({
    hasData: hasList,
    loadStatus,
  })

  useEffect(() => {
    dispatch(fetchCmsSettings())
  }, [dispatch])

  useEffect(() => {
    if (loadStatus !== 'succeeded') return
    const next = {}
    for (const field of SETTINGS_FIELDS) {
      next[field.key] = valueFromItems(items, field)
    }
    setDraft(next)
  }, [items, loadStatus])

  const dirty = useMemo(() => {
    return SETTINGS_FIELDS.some((field) => {
      const current = valueFromItems(items, field)
      const next = draft[field.key]
      if (field.type === 'list' || field.type === 'social') {
        return !listsEqual(current, next)
      }
      if (field.type === 'boolean') return Boolean(current) !== Boolean(next)
      return String(next ?? '') !== String(current ?? '')
    })
  }, [draft, items])

  function updateListItem(key, index, value) {
    setDraft((prev) => {
      const list = Array.isArray(prev[key]) ? [...prev[key]] : ['']
      list[index] = value
      return { ...prev, [key]: list }
    })
  }

  function addListItem(key) {
    setDraft((prev) => {
      const list = Array.isArray(prev[key]) ? [...prev[key]] : []
      return { ...prev, [key]: [...list, ''] }
    })
  }

  function removeListItem(key, index) {
    setDraft((prev) => {
      const list = Array.isArray(prev[key]) ? [...prev[key]] : []
      const next = list.filter((_, i) => i !== index)
      return { ...prev, [key]: next.length ? next : [''] }
    })
  }

  function confirmPendingRemove() {
    if (!pendingRemove) return
    if (pendingRemove.type === 'list') {
      removeListItem(pendingRemove.key, pendingRemove.index)
    } else if (pendingRemove.type === 'social') {
      removeSocialItem(pendingRemove.index)
    }
    setPendingRemove(null)
  }

  function updateSocialItem(index, patch) {
    setDraft((prev) => {
      const list = Array.isArray(prev.social_links)
        ? prev.social_links.map((item) => ({ ...item }))
        : [createEmptySocialItem()]
      const current = { ...(list[index] || createEmptySocialItem()), ...patch }
      if (patch.platform) {
        const meta =
          SOCIAL_PLATFORM_OPTIONS.find((p) => p.value === patch.platform) ||
          SOCIAL_PLATFORM_OPTIONS[0]
        current.label = meta.label
        current.icon = meta.icon
      }
      list[index] = current
      return { ...prev, social_links: list }
    })
  }

  function addSocialItem() {
    setDraft((prev) => {
      const list = Array.isArray(prev.social_links) ? [...prev.social_links] : []
      return { ...prev, social_links: [...list, createEmptySocialItem()] }
    })
  }

  function removeSocialItem(index) {
    setDraft((prev) => {
      const list = Array.isArray(prev.social_links) ? [...prev.social_links] : []
      const next = list.filter((_, i) => i !== index)
      return {
        ...prev,
        social_links: next.length ? next : [createEmptySocialItem()],
      }
    })
  }

  async function handleSave() {
    setMessage('')
    dispatch(clearCmsSettingsError())
    const entries = SETTINGS_FIELDS.map((field) => ({
      key: field.key,
      value: normalizeSettingValue(field, draft[field.key]),
      group: field.group,
      label: field.label,
    }))
    const result = await dispatch(saveCmsSettings(entries))
    if (saveCmsSettings.fulfilled.match(result)) {
      setMessage('Settings saved. Public footer and navbar will use these values.')
      toast.success('Site settings were saved.', 'Saved')
      dispatch(fetchSiteSettings())
    } else {
      toast.error(
        result.payload ||
          error ||
          'Site settings could not be saved. Please try again.',
      )
    }
  }

  const textFields = SETTINGS_FIELDS.filter((field) => field.type === 'text')
  const imageFields = SETTINGS_FIELDS.filter((field) => field.type === 'image')
  const listFields = SETTINGS_FIELDS.filter((field) => field.type === 'list')
  const socialField = SETTINGS_FIELDS.find((field) => field.type === 'social')
  const socialLinks = Array.isArray(draft.social_links)
    ? draft.social_links
    : [createEmptySocialItem()]

  return (
    <div className="cms-home">
      <div className="cms-home__header">
        <div className="cms-home__toolbar">
          <div>
            <h2 className="cms-panel__title">Settings</h2>
            <p className="cms-home__intro">
              Global defaults for the CMS and public site: logo, favicon,
              contact details, and social icons. Upload or paste a media URL,
              then save.
            </p>
          </div>
          <div className="cms-home__actions">
            <button
              type="button"
              className="cms-shell__btn cms-shell__btn--primary"
              onClick={handleSave}
              disabled={
                contentLoading ||
                !hasData ||
                saveStatus === 'loading' ||
                !dirty
              }
            >
              <span>{saveStatus === 'loading' ? 'Saving…' : 'Save settings'}</span>
              <span className="cms-shell__btn-icon" aria-hidden="true">
                <span className="cms-shell__btn-arrow">→</span>
              </span>
            </button>
          </div>
        </div>
        {error && !contentLoading && hasData ? (
          <p className="cms-home__status is-error">
            {error}
          </p>
        ) : null}
      </div>

      {contentLoading ? (
        <CmsContentAreaLoader label="Loading settings" />
      ) : null}

      {!contentLoading && !hasData && loadStatus === 'failed' ? (
        <div className="cms-panel">
          <h2 className="cms-panel__title">Settings unavailable</h2>
          <p className="cms-panel__text">
            {error ||
              'We couldn’t load settings. Please refresh and try again.'}
          </p>
        </div>
      ) : null}

      {!contentLoading && hasData ? (
      <article className="cms-home__tabpanel cms-panel">
        <div className="cms-home__tabpanel-head">
          <h3 className="cms-home__tabpanel-title">Project defaults</h3>
          <span className="cms-home__section-meta">
            branding · contact · social
          </span>
        </div>

        <div className="cms-home__grid">
          {textFields.map((field) => (
            <label
              key={field.key}
              className={`cms-home__field cms-home__field--full${
                draft[field.key] ? ' is-filled' : ''
              }`}
            >
              <input
                className="cms-home__input"
                type="text"
                value={draft[field.key] ?? ''}
                placeholder=" "
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
              />
              <span className="cms-home__label">{field.label}</span>
            </label>
          ))}
        </div>

        {imageFields.length ? (
          <section className="cms-settings__list-block">
            <div className="cms-home__tabpanel-head">
              <div>
                <h4 className="cms-settings__list-title">Branding</h4>
                <p className="cms-settings__list-hint">
                  Used in the navbar, footer, CMS shell, and browser tab.
                  Upload from Media Library or paste a copied URL.
                </p>
              </div>
            </div>
            <div className="cms-settings__branding-grid">
              {imageFields.map((field) => (
                <CmsImageField
                  key={field.key}
                  label={field.label}
                  value={draft[field.key] ?? ''}
                  onChange={(value) =>
                    setDraft((prev) => ({ ...prev, [field.key]: value }))
                  }
                  showAlt={false}
                  folder="logos"
                />
              ))}
            </div>
          </section>
        ) : null}

        {listFields.map((field) => {
          const values = Array.isArray(draft[field.key])
            ? draft[field.key]
            : ['']
          return (
            <section key={field.key} className="cms-settings__list-block">
              <div className="cms-home__tabpanel-head">
                <div>
                  <h4 className="cms-settings__list-title">{field.label}</h4>
                  <p className="cms-settings__list-hint">
                    Shown in the public footer. Each row can be removed on its
                    own.
                  </p>
                </div>
                <div className="cms-home__actions">
                  <button
                    type="button"
                    className="cms-shell__btn cms-shell__btn--primary"
                    onClick={() => addListItem(field.key)}
                  >
                    <span>Add {field.itemLabel.toLowerCase()}</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:plus" size={13} />
                    </span>
                  </button>
                </div>
              </div>
              <div className="cms-settings__list-rows">
                {values.map((value, index) => (
                  <div
                    key={`${field.key}-${index}`}
                    className="cms-settings__list-row"
                  >
                    <label
                      className={`cms-home__field${value ? ' is-filled' : ''}`}
                    >
                      <input
                        className="cms-home__input"
                        type={field.inputType || 'text'}
                        value={value}
                        placeholder=" "
                        onChange={(e) =>
                          updateListItem(field.key, index, e.target.value)
                        }
                      />
                      <span className="cms-home__label">
                        {field.itemLabel} {index + 1}
                      </span>
                    </label>
                    <button
                      type="button"
                      className="cms-home__danger-btn cms-settings__row-remove"
                      onClick={() =>
                        setPendingRemove({
                          type: 'list',
                          key: field.key,
                          index,
                          label:
                            String(value || '').trim() ||
                            `${field.itemLabel} ${index + 1}`,
                        })
                      }
                      disabled={values.length <= 1}
                    >
                      <span>Delete</span>
                      <span className="cms-shell__btn-icon" aria-hidden="true">
                        <AppIcon icon="lucide:trash-2" size={13} />
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )
        })}

        {socialField ? (
          <section className="cms-settings__list-block">
            <div className="cms-home__tabpanel-head">
              <div>
                <h4 className="cms-settings__list-title">{socialField.label}</h4>
                <p className="cms-settings__list-hint">
                  Used in the public navbar and footer. Add LinkedIn, X,
                  Instagram, and more.
                </p>
              </div>
              <div className="cms-home__actions">
                <button
                  type="button"
                  className="cms-shell__btn cms-shell__btn--primary"
                  onClick={addSocialItem}
                >
                  <span>Add social</span>
                  <span className="cms-shell__btn-icon" aria-hidden="true">
                    <AppIcon icon="lucide:plus" size={13} />
                  </span>
                </button>
              </div>
            </div>
            <div className="cms-settings__list-rows">
              {socialLinks.map((item, index) => (
                <div
                  key={`social-${index}`}
                  className="cms-settings__social-row"
                >
                  <FormSelect
                    label="Platform"
                    value={item.platform || 'linkedin'}
                    onChange={(value) =>
                      updateSocialItem(index, { platform: value })
                    }
                    options={SOCIAL_PLATFORM_OPTIONS}
                    getOptionLabel={(option) => option.label}
                    getOptionValue={(option) => option.value}
                    fieldClassName="cms-settings__social-platform"
                  />
                  <label
                    className={`cms-home__field${item.url ? ' is-filled' : ''}`}
                  >
                    <input
                      className="cms-home__input"
                      type="url"
                      value={item.url || ''}
                      placeholder=" "
                      onChange={(e) =>
                        updateSocialItem(index, { url: e.target.value })
                      }
                    />
                    <span className="cms-home__label">Profile URL</span>
                  </label>
                  <button
                    type="button"
                    className="cms-home__danger-btn cms-settings__row-remove"
                    onClick={() =>
                      setPendingRemove({
                        type: 'social',
                        index,
                        label:
                          item.label ||
                          item.platform ||
                          `Social link ${index + 1}`,
                      })
                    }
                    disabled={socialLinks.length <= 1}
                  >
                    <span>Delete</span>
                    <span className="cms-shell__btn-icon" aria-hidden="true">
                      <AppIcon icon="lucide:trash-2" size={13} />
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </article>
      ) : null}

      <CmsConfirmDialog
        open={Boolean(pendingRemove)}
        title="Delete item"
        description={
          pendingRemove ? (
            <>
              This will delete <strong>{pendingRemove.label}</strong> from
              settings. Save afterward to apply the change.
            </>
          ) : null
        }
        confirmLabel="Delete"
        onCancel={() => setPendingRemove(null)}
        onConfirm={confirmPendingRemove}
      />
    </div>
  )
}
