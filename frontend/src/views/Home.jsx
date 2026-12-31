'use client'

import { useMemo } from 'react'
import { useRetryPublicFetch } from '../store/useRetryPublicFetch'
import { fetchHomePage } from '../store/slices/home/fetchHomePage'
import Navbar from '../components/Navbar'
import HomeHero from '../components/HomeHero'
import WhoWeAre from '../components/WhoWeAre'
import WhyChooseUs from '../components/WhyChooseUs'
import OurServices from '../components/OurServices'
import PlatformsWeDeliver from '../components/PlatformsWeDeliver'
import ConsultationCTA from '../components/ConsultationCTA'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import {
  selectHomeMetaStatus,
  selectHomeOrder,
} from '../store/slices/home/homeMetaSlice'
import { selectHeroEnabled } from '../store/slices/home/heroSlice'
import { selectWhoWeAreEnabled } from '../store/slices/home/whoWeAreSlice'
import { selectWhyChooseUsEnabled } from '../store/slices/home/whyChooseUsSlice'
import { selectOurServicesEnabled } from '../store/slices/home/ourServicesSlice'
import { selectPlatformsEnabled } from '../store/slices/home/platformsSlice'
import { selectConsultationEnabled } from '../store/slices/home/consultationSlice'

const SECTION_COMPONENTS = {
  hero: HomeHero,
  whoWeAre: WhoWeAre,
  whyChooseUs: WhyChooseUs,
  ourServices: OurServices,
  platforms: PlatformsWeDeliver,
  consultation: ConsultationCTA,
}

export default function Home() {
  const order = useAppSelector(selectHomeOrder)
  const status = useAppSelector(selectHomeMetaStatus)
  const heroEnabled = useAppSelector(selectHeroEnabled)
  const whoWeAreEnabled = useAppSelector(selectWhoWeAreEnabled)
  const whyChooseUsEnabled = useAppSelector(selectWhyChooseUsEnabled)
  const ourServicesEnabled = useAppSelector(selectOurServicesEnabled)
  const platformsEnabled = useAppSelector(selectPlatformsEnabled)
  const consultationEnabled = useAppSelector(selectConsultationEnabled)
  useRetryPublicFetch(status, fetchHomePage)

  const sections = useMemo(() => {
    if (status !== 'succeeded') return []
    const enabledMap = {
      hero: heroEnabled,
      whoWeAre: whoWeAreEnabled,
      whyChooseUs: whyChooseUsEnabled,
      ourServices: ourServicesEnabled,
      platforms: platformsEnabled,
      consultation: consultationEnabled,
    }
    return order
      .map((sectionId) => {
        const Component = SECTION_COMPONENTS[sectionId]
        if (!Component || !enabledMap[sectionId]) return null
        return { sectionId, Component }
      })
      .filter(Boolean)
  }, [
    status,
    order,
    heroEnabled,
    whoWeAreEnabled,
    whyChooseUsEnabled,
    ourServicesEnabled,
    platformsEnabled,
    consultationEnabled,
  ])

  return (
    <AppParticlesProvider>
      <div className="home-page" aria-busy={status !== 'succeeded' && status !== 'failed'}>
        <Navbar />
        {sections.map(({ sectionId, Component }) => (
          <div key={sectionId} className="home-page__section">
            <Component />
          </div>
        ))}
      </div>
    </AppParticlesProvider>
  )
}
