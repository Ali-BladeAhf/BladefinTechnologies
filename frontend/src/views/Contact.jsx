'use client'

import { useMemo } from 'react'
import Navbar from '../components/Navbar'
import ContactHero from '../components/ContactHero'
import ContactOffices from '../components/ContactOffices'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import { useRetryPublicFetch } from '../store/useRetryPublicFetch'
import { fetchContactPage } from '../store/slices/contact/fetchContactPage'
import {
  selectContactMetaStatus,
  selectContactOrder,
} from '../store/slices/contact/contactMetaSlice'
import { selectContactHeroEnabled } from '../store/slices/contact/contactHeroSlice'
import { selectContactOfficesEnabled } from '../store/slices/contact/contactOfficesSlice'

const SECTION_COMPONENTS = {
  hero: ContactHero,
  offices: ContactOffices,
}

export default function Contact() {
  const order = useAppSelector(selectContactOrder)
  const status = useAppSelector(selectContactMetaStatus)
  const heroEnabled = useAppSelector(selectContactHeroEnabled)
  const officesEnabled = useAppSelector(selectContactOfficesEnabled)
  useRetryPublicFetch(status, fetchContactPage)

  const sections = useMemo(() => {
    if (status !== 'succeeded') return []
    const enabledMap = {
      hero: heroEnabled,
      offices: officesEnabled,
    }
    return order
      .map((sectionId) => {
        const Component = SECTION_COMPONENTS[sectionId]
        if (!Component || !enabledMap[sectionId]) return null
        return { sectionId, Component }
      })
      .filter(Boolean)
  }, [status, order, heroEnabled, officesEnabled])

  return (
    <AppParticlesProvider>
      <div className="home-page contact-page" aria-busy={status !== 'succeeded' && status !== 'failed'}>
        <Navbar />
        {sections.map(({ sectionId, Component }) => (
          <div key={sectionId} className="contact-page__section">
            <Component />
          </div>
        ))}
      </div>
    </AppParticlesProvider>
  )
}
