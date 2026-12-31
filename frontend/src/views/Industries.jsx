'use client'

import { useMemo } from 'react'
import { useRetryPublicFetch } from '../store/useRetryPublicFetch'
import { fetchIndustriesPage } from '../store/slices/industries/fetchIndustriesPage'
import Navbar from '../components/Navbar'
import IndustriesHero from '../components/IndustriesHero'
import IndustriesServe from '../components/IndustriesServe'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import {
  selectIndustriesMetaStatus,
  selectIndustriesOrder,
} from '../store/slices/industries/industriesMetaSlice'
import { selectIndustriesHeroEnabled } from '../store/slices/industries/industriesHeroSlice'
import { selectIndustriesServeEnabled } from '../store/slices/industries/industriesServeSlice'

const SECTION_COMPONENTS = {
  hero: IndustriesHero,
  serve: IndustriesServe,
}

export default function Industries() {
  const order = useAppSelector(selectIndustriesOrder)
  const status = useAppSelector(selectIndustriesMetaStatus)
  const heroEnabled = useAppSelector(selectIndustriesHeroEnabled)
  const serveEnabled = useAppSelector(selectIndustriesServeEnabled)
  useRetryPublicFetch(status, fetchIndustriesPage)

  const sections = useMemo(() => {
    if (status !== 'succeeded') return []
    const enabledMap = {
      hero: heroEnabled,
      serve: serveEnabled,
    }
    return order
      .map((sectionId) => {
        const Component = SECTION_COMPONENTS[sectionId]
        if (!Component || !enabledMap[sectionId]) return null
        return { sectionId, Component }
      })
      .filter(Boolean)
  }, [status, order, heroEnabled, serveEnabled])

  return (
    <AppParticlesProvider>
      <div className="home-page industries-page" aria-busy={status !== 'succeeded' && status !== 'failed'}>
        <Navbar />
        {sections.map(({ sectionId, Component }) => (
          <div key={sectionId} className="industries-page__section">
            <Component />
          </div>
        ))}
      </div>
    </AppParticlesProvider>
  )
}
