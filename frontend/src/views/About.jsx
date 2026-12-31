'use client'

import { useMemo } from 'react'
import { useRetryPublicFetch } from '../store/useRetryPublicFetch'
import { fetchAboutPage } from '../store/slices/about/fetchAboutPage'
import Navbar from '../components/Navbar'
import AboutHero from '../components/AboutHero'
import WhyTrustBladefin from '../components/WhyTrustBladefin'
import WhatGuidesUs from '../components/WhatGuidesUs'
import OurCulture from '../components/OurCulture'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import {
  selectAboutMetaStatus,
  selectAboutOrder,
} from '../store/slices/about/aboutMetaSlice'
import { selectAboutHeroEnabled } from '../store/slices/about/aboutHeroSlice'
import { selectWhyTrustEnabled } from '../store/slices/about/whyTrustSlice'
import { selectWhatGuidesUsEnabled } from '../store/slices/about/whatGuidesUsSlice'
import { selectOurCultureEnabled } from '../store/slices/about/ourCultureSlice'

const SECTION_COMPONENTS = {
  hero: AboutHero,
  whyTrust: WhyTrustBladefin,
  whatGuidesUs: WhatGuidesUs,
  ourCulture: OurCulture,
}

export default function About() {
  const order = useAppSelector(selectAboutOrder)
  const status = useAppSelector(selectAboutMetaStatus)
  const heroEnabled = useAppSelector(selectAboutHeroEnabled)
  const whyTrustEnabled = useAppSelector(selectWhyTrustEnabled)
  const whatGuidesUsEnabled = useAppSelector(selectWhatGuidesUsEnabled)
  const ourCultureEnabled = useAppSelector(selectOurCultureEnabled)
  useRetryPublicFetch(status, fetchAboutPage)

  const sections = useMemo(() => {
    if (status !== 'succeeded') return []
    const enabledMap = {
      hero: heroEnabled,
      whyTrust: whyTrustEnabled,
      whatGuidesUs: whatGuidesUsEnabled,
      ourCulture: ourCultureEnabled,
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
    whyTrustEnabled,
    whatGuidesUsEnabled,
    ourCultureEnabled,
  ])

  return (
    <AppParticlesProvider>
      <div className="home-page about-page" aria-busy={status !== 'succeeded' && status !== 'failed'}>
        <Navbar />
        {sections.map(({ sectionId, Component }) => (
          <div key={sectionId} className="about-page__section">
            <Component />
          </div>
        ))}
      </div>
    </AppParticlesProvider>
  )
}
