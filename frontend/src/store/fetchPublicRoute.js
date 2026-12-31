import { fetchAboutPage } from './slices/about/fetchAboutPage'
import { fetchCareersPage } from './slices/careers/fetchCareersPage'
import { fetchContactPage } from './slices/contact/fetchContactPage'
import { fetchContentByKey } from './slices/contentSlice'
import { fetchHomePage } from './slices/home/fetchHomePage'
import { fetchIndustriesPage } from './slices/industries/fetchIndustriesPage'
import { fetchOpenJobs } from './slices/jobsSlice'
import { fetchServices } from './slices/servicesSlice'
import { fetchSiteSettings } from './slices/siteSettingsSlice'
import { fetchWorkPage } from './slices/work/fetchWorkPage'

const LEGAL_KEYS = {
  '/faq': 'legal-faq',
  '/privacy': 'legal-privacy',
  '/terms': 'legal-terms',
  '/cookies': 'legal-cookies',
}

function needsFetch(status) {
  return status !== 'loading' && status !== 'succeeded'
}

function normalizePath(pathname) {
  if (!pathname) return '/'
  const path = String(pathname).split('?')[0].split('#')[0]
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1)
  return path || '/'
}

export function isCmsPath(pathname) {
  const path = normalizePath(pathname)
  return path === '/cms' || path.startsWith('/cms/')
}

function fetchContentKey(store, key) {
  const content = store.getState().content
  if (content.byKey?.[key]) return
  if (content.keyStatus?.[key] === 'loading') return
  store.dispatch(fetchContentByKey(key))
}

/**
 * Load only the APIs the current public route needs.
 * Shared chrome: settings, services, location.
 * CMS routes only need settings for auth branding.
 */
export function hydratePublicStore(store, pathname = '/') {
  const path = normalizePath(pathname)
  const state = store.getState()

  if (needsFetch(state.siteSettings.status)) {
    store.dispatch(fetchSiteSettings())
  }

  if (isCmsPath(path)) return

  if (needsFetch(state.services.status)) {
    store.dispatch(fetchServices())
  }
  fetchContentKey(store, 'location')

  if (path === '/') {
    if (needsFetch(state.homeMeta.status)) store.dispatch(fetchHomePage())
    return
  }

  if (path.startsWith('/about')) {
    if (needsFetch(state.aboutMeta.status)) store.dispatch(fetchAboutPage())
    return
  }

  if (path.startsWith('/industries')) {
    if (needsFetch(state.industriesMeta.status)) {
      store.dispatch(fetchIndustriesPage())
    }
    return
  }

  if (path.startsWith('/work')) {
    if (needsFetch(state.workMeta.status)) store.dispatch(fetchWorkPage())
    return
  }

  if (path.startsWith('/contact')) {
    if (needsFetch(state.contactMeta.status)) store.dispatch(fetchContactPage())
    return
  }

  if (path.startsWith('/careers')) {
    if (needsFetch(state.careersMeta.status)) store.dispatch(fetchCareersPage())
    if (needsFetch(state.jobs.status)) store.dispatch(fetchOpenJobs())
    return
  }

  const legalKey = LEGAL_KEYS[path]
  if (legalKey) fetchContentKey(store, legalKey)
}
