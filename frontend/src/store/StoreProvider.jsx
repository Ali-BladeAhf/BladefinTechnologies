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

export default function StoreProvider({ children }) {
  const storeRef = useRef(null)

  if (!storeRef.current) {
    storeRef.current = makeStore()
    // Public store starts empty — hydrate from API only.
    storeRef.current.dispatch(fetchSiteSettings())
    storeRef.current.dispatch(fetchServices())
    storeRef.current.dispatch(fetchSiteContent())
    storeRef.current.dispatch(fetchHomePage())
    storeRef.current.dispatch(fetchAboutPage())
    storeRef.current.dispatch(fetchIndustriesPage())
    storeRef.current.dispatch(fetchWorkPage())
    storeRef.current.dispatch(fetchContactPage())
    storeRef.current.dispatch(fetchCareersPage())
    storeRef.current.dispatch(fetchOpenJobs())
  }

  return <Provider store={storeRef.current}>{children}</Provider>
}
