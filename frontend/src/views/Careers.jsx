'use client'

import { useMemo } from 'react'
import { useRetryPublicFetch } from '../store/useRetryPublicFetch'
import { fetchCareersPage } from '../store/slices/careers/fetchCareersPage'
import Navbar from '../components/Navbar'
import CareersHero from '../components/CareersHero'
import CareersOpenRoles from '../components/CareersOpenRoles'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import {
  selectCareersMetaStatus,
  selectCareersOrder,
} from '../store/slices/careers/careersMetaSlice'
import { selectCareersHeroEnabled } from '../store/slices/careers/careersHeroSlice'
import { selectCareersOpenRolesEnabled } from '../store/slices/careers/careersOpenRolesSlice'

const SECTION_COMPONENTS = {
  hero: CareersHero,
  openRoles: CareersOpenRoles,
}

export default function Careers() {
  const order = useAppSelector(selectCareersOrder)
  const status = useAppSelector(selectCareersMetaStatus)
  const heroEnabled = useAppSelector(selectCareersHeroEnabled)
  const openRolesEnabled = useAppSelector(selectCareersOpenRolesEnabled)
  useRetryPublicFetch(status, fetchCareersPage)

  const sections = useMemo(() => {
    if (status !== 'succeeded') return []
    const enabledMap = {
      hero: heroEnabled,
      openRoles: openRolesEnabled,
    }
    return order
      .map((sectionId) => {
        const Component = SECTION_COMPONENTS[sectionId]
        if (!Component || !enabledMap[sectionId]) return null
        return { sectionId, Component }
      })
      .filter(Boolean)
  }, [status, order, heroEnabled, openRolesEnabled])

  return (
    <AppParticlesProvider>
      <div className="home-page careers-page" aria-busy={status !== 'succeeded' && status !== 'failed'}>
        <Navbar />
        {sections.map(({ sectionId, Component }) => (
          <div key={sectionId} className="careers-page__section">
            <Component />
          </div>
        ))}
      </div>
    </AppParticlesProvider>
  )
}
