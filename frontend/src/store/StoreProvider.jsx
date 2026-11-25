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

export default function StoreProvider({ children }) {
  const storeRef = useRef(null)

  if (!storeRef.current) {
    storeRef.current = makeStore()
    // Public store starts empty — hydrate from API only.
    storeRef.current.dispatch(fetchServices())
    storeRef.current.dispatch(fetchSiteContent())
    storeRef.current.dispatch(fetchHomePage())
    storeRef.current.dispatch(fetchAboutPage())
    storeRef.current.dispatch(fetchIndustriesPage())
    storeRef.current.dispatch(fetchWorkPage())
  }

  return <Provider store={storeRef.current}>{children}</Provider>
}
