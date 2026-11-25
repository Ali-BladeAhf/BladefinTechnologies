'use client'

import Navbar from '../components/Navbar'
import CareersHero from '../components/CareersHero'
import CareersOpenRoles from '../components/CareersOpenRoles'
import { AppParticlesProvider } from '../components/ParticlesBackground'

export default function Careers() {
  return (
    <AppParticlesProvider>
      <div className="home-page careers-page">
        <Navbar />
        <CareersHero />
        <CareersOpenRoles />
      </div>
    </AppParticlesProvider>
  )
}
