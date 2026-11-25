'use client'

import Navbar from '../components/Navbar'
import AboutHero from '../components/AboutHero'
import WhyTrustBladefin from '../components/WhyTrustBladefin'
import WhatGuidesUs from '../components/WhatGuidesUs'
import OurCulture from '../components/OurCulture'
import { AppParticlesProvider } from '../components/ParticlesBackground'

export default function About() {
  return (
    <AppParticlesProvider>
      <div className="home-page about-page">
        <Navbar />
        <AboutHero />
        <WhyTrustBladefin />
        <WhatGuidesUs />
        <OurCulture />
      </div>
    </AppParticlesProvider>
  )
}
