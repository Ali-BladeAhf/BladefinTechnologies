'use client'

import { useEffect } from 'react'
import { navigateWithTransition } from '../lib/pageTransition'
import Navbar from '../components/Navbar'
import ServiceHero from '../components/ServiceHero'
import ServiceOverview from '../components/ServiceOverview'
import ServiceApproach from '../components/ServiceApproach'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { fetchServiceBySlug } from '../store/slices/servicesSlice'

export default function Service({ slug }) {
  const dispatch = useAppDispatch()
  const listStatus = useAppSelector((s) => s.services.status)
  const fromList = useAppSelector((s) =>
    (s.services.items || []).find((item) => item?.slug === slug),
  )
  const current = useAppSelector((s) => s.services.current)
  const currentSlug = useAppSelector((s) => s.services.currentSlug)
  const currentStatus = useAppSelector((s) => s.services.currentStatus)
  const service =
    fromList || (currentSlug === slug && current?.slug === slug ? current : null)

  useEffect(() => {
    if (!slug || fromList) return undefined
    if (listStatus === 'idle' || listStatus === 'loading') return undefined
    dispatch(fetchServiceBySlug(slug))
    return undefined
  }, [dispatch, slug, fromList, listStatus])

  useEffect(() => {
    if (service) return
    if (listStatus !== 'succeeded' && listStatus !== 'failed') return
    if (currentStatus === 'failed' && currentSlug === slug) {
      navigateWithTransition('/', { replace: true })
    }
  }, [service, listStatus, currentStatus, currentSlug, slug])

  if (!service) {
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
