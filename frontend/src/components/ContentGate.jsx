'use client'

import { useAppSelector } from '../store/hooks'

/**
 * Waits for CMS content + services before rendering children.
 * Keeps the UI from flashing empty nav/footer while axios loads.
 */
export default function ContentGate({ children, requireServices = false }) {
  const contentStatus = useAppSelector((s) => s.content.status)
  const servicesStatus = useAppSelector((s) => s.services.status)

  const waiting =
    contentStatus === 'idle' ||
    contentStatus === 'loading' ||
    (requireServices && (servicesStatus === 'idle' || servicesStatus === 'loading'))

  if (waiting) {
    return <div style={{ minHeight: '40vh' }} aria-busy="true" />
  }

  if (contentStatus === 'failed') {
    return (
      <div style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <p>Unable to load site content from the CMS.</p>
        <p style={{ opacity: 0.7 }}>Check that the API is running on the configured URL.</p>
      </div>
    )
  }

  return children
}
