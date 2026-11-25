'use client'

import Navbar from '../components/Navbar'
import IndustriesHero from '../components/IndustriesHero'
import IndustriesServe from '../components/IndustriesServe'
import { AppParticlesProvider } from '../components/ParticlesBackground'

export default function Industries() {
  return (
    <AppParticlesProvider>
      <div className="home-page industries-page">
        <Navbar />
        <IndustriesHero />
        <IndustriesServe />
      </div>
    </AppParticlesProvider>
  )
}
