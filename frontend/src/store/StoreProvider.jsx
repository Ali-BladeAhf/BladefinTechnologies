'use client'

import { useRef } from 'react'
import { Provider } from 'react-redux'
import { makeStore } from './index'
import { fetchServices } from './slices/servicesSlice'
import { fetchSiteContent } from './slices/contentSlice'
import { fetchHomePage } from './slices/home/fetchHomePage'
import { fetchAboutPage } from './slices/about/fetchAboutPage'
import { fetchIndustriesPage } from './slices/industries/fetchIndustriesPage'
import { fetchWorkPage } from './slices/work/fetchWorkPage'
import { fetchContactPage } from './slices/contact/fetchContactPage'
import { fetchCareersPage } from './slices/careers/fetchCareersPage'
import { fetchOpenJobs } from './slices/jobsSlice'
import { fetchSiteSettings } from './slices/siteSettingsSlice'

function fetchCurrentRoute(store, pathname) {
  if (pathname.startsWith('/about')) store.dispatch(fetchAboutPage())
  else if (pathname.startsWith('/industries')) store.dispatch(fetchIndustriesPage())
  else if (pathname.startsWith('/work')) store.dispatch(fetchWorkPage())
  else if (pathname.startsWith('/contact')) store.dispatch(fetchContactPage())
  else if (pathname.startsWith('/careers')) {
    store.dispatch(fetchCareersPage())
    store.dispatch(fetchOpenJobs())
  }
}

export default function StoreProvider({ children }) {
  const storeRef = useRef(null)

  if (!storeRef.current) {
    storeRef.current = makeStore()
    // Public store starts empty — hydrate home/nav first so the page paints
    // before legal/location docs and off-route pages contend for the API.
    const store = storeRef.current
    store.dispatch(fetchSiteSettings())
    store.dispatch(fetchServices())
    store.dispatch(fetchHomePage())
    if (typeof window !== 'undefined') {
      fetchCurrentRoute(store, window.location.pathname)
    }

    const deferSecondary = () => {
      store.dispatch(fetchSiteContent())
      store.dispatch(fetchAboutPage())
      store.dispatch(fetchIndustriesPage())
      store.dispatch(fetchWorkPage())
      store.dispatch(fetchContactPage())
      store.dispatch(fetchCareersPage())
      store.dispatch(fetchOpenJobs())
    }
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      window.requestIdleCallback(deferSecondary, { timeout: 1500 })
    } else {
      setTimeout(deferSecondary, 0)
    }
  }

  return <Provider store={storeRef.current}>{children}</Provider>
}
