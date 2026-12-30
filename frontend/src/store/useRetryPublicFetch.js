'use client'

import { useEffect, useRef } from 'react'
import { useAppDispatch } from './hooks'

/** Re-run a public page fetch once if the first attempt failed. */
export function useRetryPublicFetch(status, fetcher) {
  const dispatch = useAppDispatch()
  const retried = useRef(false)

  useEffect(() => {
    if (status !== 'failed' || retried.current) return undefined
    retried.current = true
    const timer = window.setTimeout(() => {
      dispatch(fetcher())
    }, 600)
    return () => window.clearTimeout(timer)
  }, [dispatch, fetcher, status])
}
