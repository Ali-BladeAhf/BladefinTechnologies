'use client'

import { useEffect, useRef } from 'react'
import { Provider } from 'react-redux'
import { makeStore } from './index'
import { hydratePublicStore } from './fetchPublicRoute'

export default function StoreProvider({ children }) {
  const storeRef = useRef(null)

  if (!storeRef.current) {
    storeRef.current = makeStore()
  }

  useEffect(() => {
    hydratePublicStore(storeRef.current, window.location.pathname)
  }, [])

  return <Provider store={storeRef.current}>{children}</Provider>
}
