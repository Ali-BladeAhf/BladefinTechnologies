'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Navbar from '../components/Navbar'
import ServiceHero from '../components/ServiceHero'
import ServiceOverview from '../components/ServiceOverview'
import ServiceApproach from '../components/ServiceApproach'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import {
  clearCurrentService,
  fetchServiceBySlug,
} from '../store/slices/servicesSlice'

export default function Service({ slug }) {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const service = useAppSelector((s) => s.services.current)
  const status = useAppSelector((s) => s.services.currentStatus)

  useEffect(() => {
    if (!slug) return undefined
    dispatch(fetchServiceBySlug(slug))
    return () => {
      dispatch(clearCurrentService())
    }
  }, [dispatch, slug])

  useEffect(() => {
    if (status === 'failed') {
      router.replace('/')
    }
  }, [status, router])

  if (status === 'idle' || status === 'loading' || !service) {
    return <div style={{ minHeight: '100vh' }} aria-busy="true" />
  }

  return (
    <AppParticlesProvider>
      <div className="home-page service-page">
        <Navbar />
        <ServiceHero service={service} />
        <ServiceOverview service={service} />
        <ServiceApproach service={service} />
      </div>
    </AppParticlesProvider>
  )
}
