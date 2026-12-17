import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'

export const SOCIAL_PLATFORM_OPTIONS = [
  {
    value: 'linkedin',
    label: 'LinkedIn',
    icon: 'fa6-brands:linkedin-in',
    hoverIcon: 'fa6-brands:linkedin',
  },
  {
    value: 'x',
    label: 'X (Twitter)',
    icon: 'fa6-brands:x-twitter',
    hoverIcon: 'fa6-brands:x-twitter',
  },
  {
    value: 'instagram',
    label: 'Instagram',
    icon: 'fa6-brands:instagram',
    hoverIcon: 'fa6-brands:instagram',
  },
  {
    value: 'facebook',
    label: 'Facebook',
    icon: 'fa6-brands:facebook-f',
    hoverIcon: 'fa6-brands:facebook',
  },
  {
    value: 'youtube',
    label: 'YouTube',
    icon: 'fa6-brands:youtube',
    hoverIcon: 'fa6-brands:youtube',
  },
]

function platformMeta(platform) {
  return (
    SOCIAL_PLATFORM_OPTIONS.find((item) => item.value === platform) ||
    SOCIAL_PLATFORM_OPTIONS[0]
  )
}

/**
 * Keys the CMS Settings page manages (maps to Setting model).
 * `list` = string[]; `social` = [{ platform, label, url, icon }]
 */
export const SETTINGS_FIELDS = [
  {
    key: 'site_name',
    group: 'general',
    label: 'Site name',
    type: 'text',
    defaultValue: 'Bladefin Technologies',
  },
  {
    key: 'site_logo',
    group: 'general',
    label: 'Site logo',
    type: 'image',
    defaultValue: '/images/logos/bladefin-logo.png',
  },
  {
    key: 'site_favicon',
    group: 'general',
    label: 'Favicon',
    type: 'image',
    defaultValue: '/images/logos/favicon-512.png',
  },
  {
    key: 'contact_emails',
    group: 'contact',
    label: 'Contact emails',
    type: 'list',
    itemLabel: 'Email',
    inputType: 'email',
    defaultValue: ['hr@bladefintechnologies.com'],
    legacyKeys: ['contact_email'],
  },
  {
    key: 'contact_phones',
    group: 'contact',
    label: 'Contact phones',
    type: 'list',
    itemLabel: 'Phone',
    inputType: 'tel',
    defaultValue: ['+1 (206) 590-9006'],
    legacyKeys: ['contact_phone', 'phone'],
  },
  {
    key: 'social_links',
    group: 'social',
    label: 'Social links',
    type: 'social',
    defaultValue: [
      {
        platform: 'linkedin',
        label: 'LinkedIn',
        url: 'https://www.linkedin.com/company/bladefintechnologies',
        icon: 'fa6-brands:linkedin-in',
      },
    ],
    legacyKeys: ['linkedin_url'],
  },
]

function asStringList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item ?? '').trim()).filter(Boolean)
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/[,;\n]+/)
      .map((part) => part.trim())
      .filter(Boolean)
  }
  return []
}

function asSocialList(value) {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    const platform = String(item?.platform || 'linkedin').toLowerCase()
    const meta = platformMeta(platform)
    return {
      platform,
      label: String(item?.label || meta.label).trim() || meta.label,
      url: String(item?.url || '').trim(),
      icon: String(item?.icon || meta.icon).trim() || meta.icon,
    }
  })
}

function emptySocialItem() {
  const meta = SOCIAL_PLATFORM_OPTIONS[0]
  return {
    platform: meta.value,
    label: meta.label,
    url: '',
    icon: meta.icon,
  }
}

/** Resolve draft value for a field from API items (+ legacy keys). */
export function valueFromItems(items, field) {
  const found = items.find((item) => item.key === field.key)
  if (found != null) {
    if (field.type === 'list') {
      const list = asStringList(found.value)
      return list.length ? list : [...(field.defaultValue || [])]
    }
    if (field.type === 'social') {
      const list = asSocialList(found.value).filter((item) => item.url)
      return list.length ? list : structuredClone(field.defaultValue || [])
    }
    if (field.type === 'boolean') return Boolean(found.value)
    return found.value
  }

  if (field.type === 'list' && field.legacyKeys?.length) {
    for (const legacyKey of field.legacyKeys) {
      const legacy = items.find((item) => item.key === legacyKey)
      if (legacy != null) {
        const list = asStringList(legacy.value)
        if (list.length) return list
      }
    }
  }

  if (field.type === 'social' && field.legacyKeys?.length) {
    for (const legacyKey of field.legacyKeys) {
      const legacy = items.find((item) => item.key === legacyKey)
      if (legacy?.value) {
        const meta = platformMeta('linkedin')
        return [
          {
            platform: 'linkedin',
            label: meta.label,
            url: String(legacy.value).trim(),
            icon: meta.icon,
          },
        ]
      }
    }
  }

  if (field.type === 'list') return [...(field.defaultValue || [])]
  if (field.type === 'social')
    return structuredClone(field.defaultValue || [emptySocialItem()])
  return field.defaultValue
}

export function normalizeSettingValue(field, raw) {
  if (field.type === 'boolean') return Boolean(raw)
  if (field.type === 'list') {
    return asStringList(raw)
  }
  if (field.type === 'social') {
    return asSocialList(raw).filter((item) => item.url)
  }
  return String(raw ?? '').trim()
}

export function createEmptySocialItem() {
  return emptySocialItem()
}

export const fetchCmsSettings = createAsyncThunk(
  'cmsSettings/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/settings')
      return data.data || []
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const saveCmsSettings = createAsyncThunk(
  'cmsSettings/save',
  async (entries, { rejectWithValue }) => {
    try {
      const results = []
      for (const entry of entries) {
        const { data } = await cmsAxios.put('/settings', entry)
        results.push(data.data)
      }
      return results
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

const initialState = {
  items: [],
  status: 'idle',
  saveStatus: 'idle',
  error: null,
}

const cmsSettingsSlice = createSlice({
  name: 'cmsSettings',
  initialState,
  reducers: {
    clearCmsSettingsError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsSettings.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsSettings.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchCmsSettings.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load settings'
      })
      .addCase(saveCmsSettings.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsSettings.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        const byKey = new Map(state.items.map((item) => [item.key, item]))
        for (const item of action.payload || []) {
          byKey.set(item.key, item)
        }
        state.items = Array.from(byKey.values())
      })
      .addCase(saveCmsSettings.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save settings'
      })
  },
})

export const { clearCmsSettingsError } = cmsSettingsSlice.actions
export default cmsSettingsSlice.reducer

export const selectCmsSettings = (state) => state.cmsSettings.items
export const selectCmsSettingsStatus = (state) => state.cmsSettings.status
export const selectCmsSettingsSaveStatus = (state) => state.cmsSettings.saveStatus
export const selectCmsSettingsError = (state) => state.cmsSettings.error
