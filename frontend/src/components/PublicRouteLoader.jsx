'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useAppStore } from '../store/hooks'
import { hydratePublicStore } from '../store/fetchPublicRoute'

/** Fetch the current public route after client-side navigation. */
export default function PublicRouteLoader() {
  const pathname = usePathname()
  const store = useAppStore()

  useEffect(() => {
    hydratePublicStore(store, pathname)
  }, [pathname, store])

  return null
}
