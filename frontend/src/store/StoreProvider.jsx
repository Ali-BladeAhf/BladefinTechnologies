'use client'

import { useRef } from 'react'
import { Provider } from 'react-redux'
import { makeStore } from './index'
import { fetchServices } from './slices/servicesSlice'
import { fetchSiteContent } from './slices/contentSlice'
import { fetchHomePage } from './slices/home/fetchHomePage'

export default function StoreProvider({ children }) {
  const storeRef = useRef(null)

  if (!storeRef.current) {
    storeRef.current = makeStore()
    // Public store starts empty — hydrate from API only.
    storeRef.current.dispatch(fetchServices())
    storeRef.current.dispatch(fetchSiteContent())
    storeRef.current.dispatch(fetchHomePage())
  }

  return <Provider store={storeRef.current}>{children}</Provider>
}
