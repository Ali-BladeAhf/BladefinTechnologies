'use client'

import React from 'react'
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
  const enabledMap = {
    hero: useAppSelector(selectHeroEnabled),
    whoWeAre: useAppSelector(selectWhoWeAreEnabled),
    whyChooseUs: useAppSelector(selectWhyChooseUsEnabled),
    ourServices: useAppSelector(selectOurServicesEnabled),
    platforms: useAppSelector(selectPlatformsEnabled),
    consultation: useAppSelector(selectConsultationEnabled),
  }

  return (
    <AppParticlesProvider>
      <div className="home-page">
        <Navbar />
        {status === 'succeeded' &&
          order.map((sectionId) => {
            const Component = SECTION_COMPONENTS[sectionId]
            if (!Component || !enabledMap[sectionId]) return null
            return <Component key={sectionId} />
          })}
      </div>
    </AppParticlesProvider>
  )
}
