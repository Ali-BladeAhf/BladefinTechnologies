'use client'

import LegalPage from '../components/LegalPage'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'

export default function Terms() {
  const terms = useAppSelector(selectContentData('legal-terms'))
  if (!terms) {
    return <div style={{ minHeight: '100vh' }} aria-busy="true" />
  }
  return <LegalPage doc={terms} />
}
