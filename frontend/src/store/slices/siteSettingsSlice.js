import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../api/publicAxios'
import { SOCIAL_PLATFORM_OPTIONS } from './cms/cmsSettingsSlice'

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

function platformMeta(platform) {
  return (
    SOCIAL_PLATFORM_OPTIONS.find((item) => item.value === platform) ||
    SOCIAL_PLATFORM_OPTIONS[0]
  )
}

function asSocialLinks(value, items = []) {
  if (Array.isArray(value) && value.length) {
    return value
      .map((item) => {
        const platform = String(item?.platform || 'linkedin').toLowerCase()
        const meta = platformMeta(platform)
        return {
          platform,
          label: String(item?.label || meta.label).trim() || meta.label,
          url: String(item?.url || '').trim(),
          icon: String(item?.icon || meta.icon).trim() || meta.icon,
          hoverIcon: meta.hoverIcon || meta.icon,
        }
      })
      .filter((item) => item.url)
  }

  const legacy = items.find((item) => item.key === 'linkedin_url')
  if (legacy?.value) {
    const meta = platformMeta('linkedin')
    return [
      {
        platform: 'linkedin',
        label: meta.label,
        url: String(legacy.value).trim(),
        icon: meta.icon,
        hoverIcon: meta.hoverIcon,
      },
    ]
  }

  const meta = platformMeta('linkedin')
  return [
    {
      platform: 'linkedin',
      label: meta.label,
      url: 'https://www.linkedin.com/company/bladefintechnologies',
      icon: meta.icon,
      hoverIcon: meta.hoverIcon,
    },
  ]
}

function mapFromItems(items) {
  const byKey = Object.fromEntries(
    (items || []).map((item) => [item.key, item.value]),
  )

  let emails = asStringList(byKey.contact_emails)
  if (!emails.length) emails = asStringList(byKey.contact_email)

  let phones = asStringList(byKey.contact_phones)
  if (!phones.length) phones = asStringList(byKey.contact_phone)

  return {
    siteName: String(byKey.site_name || 'Bladefin Technologies'),
    logo: String(byKey.site_logo || '/images/logos/bladefin-logo.png').trim(),
    favicon: String(
      byKey.site_favicon || '/images/logos/favicon-512.png',
    ).trim(),
    emails:
      emails.length > 0 ? emails : ['hr@bladefintechnologies.com'],
    phones: phones.length > 0 ? phones : ['+1 (206) 590-9006'],
    socialLinks: asSocialLinks(byKey.social_links, items),
  }
}

export const fetchSiteSettings = createAsyncThunk(
  'siteSettings/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/settings')
      return mapFromItems(data.data || [])
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

const defaults = mapFromItems([])

const siteSettingsSlice = createSlice({
  name: 'siteSettings',
  initialState: {
    ...defaults,
    status: 'idle',
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSiteSettings.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchSiteSettings.fulfilled, (state, action) => {
        state.status = 'succeeded'
        Object.assign(state, action.payload)
      })
      .addCase(fetchSiteSettings.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load site settings'
      })
  },
})

export default siteSettingsSlice.reducer

export const selectSiteSettings = (state) => state.siteSettings
export const selectSiteEmails = (state) => state.siteSettings.emails
export const selectSitePhones = (state) => state.siteSettings.phones
export const selectSiteSocialLinks = (state) => state.siteSettings.socialLinks
export const selectSiteName = (state) => state.siteSettings.siteName
export const selectSiteLogo = (state) => state.siteSettings.logo
export const selectSiteFavicon = (state) => state.siteSettings.favicon

export function phoneToTel(phone) {
  const raw = String(phone || '').trim()
  if (!raw) return ''
  const cleaned = raw.replace(/[^\d+]/g, '')
  return cleaned.startsWith('+') ? cleaned : cleaned
}
