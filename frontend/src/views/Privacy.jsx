'use client'

import LegalPage from '../components/LegalPage'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'

export default function Privacy() {
  const privacy = useAppSelector(selectContentData('legal-privacy'))
  if (!privacy) {
    return <div style={{ minHeight: '100vh' }} aria-busy="true" />
  }
  return <LegalPage doc={privacy} />
}
